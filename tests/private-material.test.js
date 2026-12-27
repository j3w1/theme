import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import test from "node:test";
import { brotliCompressSync } from "node:zlib";
import { gitFiles, repoRoot } from "../scripts/lib/fs.mjs";
import {
  FORBIDDEN_PATTERNS,
  FORBIDDEN_TERMS,
  loadVerifiedFonts,
  MAX_FILE_BYTES,
  MAX_FONT_FILE_BYTES,
  SELF,
  scanFiles,
} from "../scripts/lib/private-material.mjs";
import { scratchDir } from "./helpers/scratch.mjs";

const scratch = path.join(repoRoot, ".cache", "private-material-test");
const AT_FONT_FACE = "@" + "font-face";
const USER_SITE = "https://" + "j3w1.github.io/";

const withFixture = async (name, content, fn) => {
  await fs.mkdir(scratch, { recursive: true });
  const file = path.join(scratch, name);
  await fs.writeFile(file, content);
  try {
    await fn(path.relative(repoRoot, file).split(path.sep).join("/"));
  } finally {
    await fs.rm(file, { force: true });
  }
};

const sha256Hex = (buf) => createHash("sha256").update(buf).digest("hex");

test("every tracked file is free of vendor terms, credentials, unlisted fonts and user-site links", async () => {
  const findings = await scanFiles(gitFiles().filter((f) => !f.startsWith("node_modules/")), { textOnly: true });
  assert.deepEqual(findings, []);
});

test("the scanner catches each class of forbidden material", async () => {
  for (const term of FORBIDDEN_TERMS) {
    await withFixture("term.txt", `an innocent line mentioning ${term} here`, async (rel) => {
      const findings = await scanFiles([rel]);
      assert.ok(findings.some((f) => /forbidden term/.test(f.problem)), term);
    });
  }
  for (const { sample } of FORBIDDEN_PATTERNS) {
    await withFixture("pattern.txt", `a line mentioning ${sample} here`, async (rel) => {
      const findings = await scanFiles([rel]);
      assert.ok(findings.some((f) => /forbidden term/.test(f.problem)), sample);
    });
  }
  await withFixture("brands.txt", "Icons: 1688, WeChat, Telegram, GitHub, Alipay, Taobao, Tmall, TikTok, Instagram, WhatsApp, Pinduoduo, Xiaohongshu, Yape, ROG Ally", async (rel) => {
    assert.deepEqual(await scanFiles([rel]), []);
  });
  await withFixture("font.bin", Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(4), Buffer.from("rest")]), async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /magic bytes/.test(f.problem)));
  });
  await withFixture("face.css", `${AT_FONT_FACE} { font-family: X; src: url(x.woff2) format('woff2'); }`, async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /font-face src/.test(f.problem)));
  });
  await withFixture("external-face.css", `${AT_FONT_FACE} { font-family: X; src: url('https://cdn.example.test/font.woff2') format('woff2'); }`, async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /font-face src/.test(f.problem)));
  });
  await withFixture("root-abs-face.css", `${AT_FONT_FACE} { font-family: X; src: url('/fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2') format('woff2'); }`, async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /font-face src/.test(f.problem)));
  });
  await withFixture("ok.css", `${AT_FONT_FACE} { font-family: X; src: local("Cascadia Mono"), local("Consolas"); }`, async (rel) => {
    assert.deepEqual(await scanFiles([rel]), []);
  });
  await withFixture("link.md", `see ${USER_SITE}wiki/`, async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /outside \/theme\//.test(f.problem)));
  });
  await withFixture("theme-link.md", `see ${USER_SITE}theme/#c-button`, async (rel) => {
    assert.deepEqual(await scanFiles([rel]), []);
  });
  await withFixture("token.txt", "ghp_" + "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", async (rel) => {
    assert.ok((await scanFiles([rel])).some((f) => /credential/.test(f.problem)));
  });
});

test("narrow font exception allows verified fonts/ entries and rejects unlisted, misplaced, oversized and external cases", async (t) => {
  // Real committed fonts/ and fonts/fonts.css pass the scan.
  const realFindings = await scanFiles(
    [
      "fonts/fonts.css",
      "fonts/README.md",
      "fonts/SOURCES.md",
      "fonts/manifest.json",
      "fonts/SHA256SUMS",
      "fonts/hack-nerd-font/ttf/HackNerdFont-Regular.ttf",
      "fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2",
      "fonts/inter/ttf/Inter-Regular.ttf",
      "fonts/inter/woff2/InterVariable.woff2",
    ],
    { textOnly: true },
  );
  assert.deepEqual(realFindings, []);

  // Build an isolated synthetic repo root to test every narrow-exception rejection path.
  const root = await scratchDir(t, "font-exception-");
  const put = async (rel, content) => {
    const full = path.join(root, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content);
  };

  const licence = Buffer.from("MIT License\n");
  const listedOk = await fs.readFile(path.join(repoRoot, "fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2"));
  const listedTooBig = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(MAX_FONT_FILE_BYTES + 1, 2)]);
  const unlisted = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(512, 3)]);
  const outside = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(512, 4)]);
  const nonFontTooBig = Buffer.alloc(MAX_FILE_BYTES + 1, 5);

  await put("fonts/fam/LICENSE.md", licence);
  await put("fonts/fam/woff2/ok.woff2", listedOk);
  await put("fonts/fam/woff2/too-big.woff2", listedTooBig);
  await put("fonts/fam/woff2/unlisted.woff2", unlisted);
  await put("assets/outside.woff2", outside);
  await put("assets/blob.bin", nonFontTooBig);
  await put("fonts/fonts.css", `${AT_FONT_FACE} { font-family: "Fam"; src: url("./fam/woff2/ok.woff2") format("woff2"); }\n`);
  await put("fonts/bad-external.css", `${AT_FONT_FACE} { font-family: "Fam"; src: url("https://example.test/ok.woff2") format("woff2"); }\n`);
  await put("fonts/bad-escape.css", `${AT_FONT_FACE} { font-family: "Fam"; src: url("../../outside.woff2") format("woff2"); }\n`);
  await put("fonts/bad-unlisted.css", `${AT_FONT_FACE} { font-family: "Fam"; src: url("./fam/woff2/unlisted.woff2") format("woff2"); }\n`);

  const manifest = {
    families: [
      {
        family: "Fam",
        licence: "fam/LICENSE.md",
        files: [
          { path: "fam/woff2/ok.woff2", sha256: sha256Hex(listedOk) },
          { path: "fam/woff2/too-big.woff2", sha256: sha256Hex(listedTooBig) },
        ],
      },
    ],
  };
  await put("fonts/manifest.json", JSON.stringify(manifest, null, 2));
  await put(
    "fonts/SHA256SUMS",
    [
      `${sha256Hex(licence)}  fam/LICENSE.md`,
      `${sha256Hex(listedOk)}  fam/woff2/ok.woff2`,
      `${sha256Hex(listedTooBig)}  fam/woff2/too-big.woff2`,
    ].join("\n") + "\n",
  );

  // Listed font under 3 MB and its relative font-face CSS pass.
  assert.deepEqual(await scanFiles(["fonts/fam/woff2/ok.woff2", "fonts/fonts.css"], { root }), []);

  // Unlisted font inside fonts/ is rejected.
  const unlistedFindings = await scanFiles(["fonts/fam/woff2/unlisted.woff2"], { root });
  assert.ok(unlistedFindings.some((f) => /font binary/.test(f.problem)));

  // Font outside fonts/ is rejected.
  const outsideFindings = await scanFiles(["assets/outside.woff2"], { root });
  assert.ok(outsideFindings.some((f) => /font binary/.test(f.problem)));

  // File over 3 MB is rejected even when listed in fonts/.
  const over3mbFindings = await scanFiles(["fonts/fam/woff2/too-big.woff2"], { root });
  assert.ok(over3mbFindings.some((f) => /exceeds 3145728 bytes/.test(f.problem)));

  // Non-font binary over 2 MB is still rejected (3 MB ceiling applies only to listed fonts).
  const over2mbFindings = await scanFiles(["assets/blob.bin"], { root });
  assert.ok(over2mbFindings.some((f) => /exceeds 2097152 bytes/.test(f.problem)));

  // External, escaping, and unlisted font-face URLs are all rejected.
  for (const css of ["fonts/bad-external.css", "fonts/bad-escape.css", "fonts/bad-unlisted.css"]) {
    const cssFindings = await scanFiles([css], { root });
    assert.ok(cssFindings.some((f) => /font-face src/.test(f.problem)), css);
  }

  // Tampering a listed font breaks its checksum and rejects it.
  await put("fonts/fam/woff2/ok.woff2", Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(1024, 9)]));
  const tamperedFindings = await scanFiles(["fonts/fam/woff2/ok.woff2"], { root });
  assert.ok(tamperedFindings.some((f) => /font binary/.test(f.problem)));
});

test("font exception requires real in-tree font magic bytes and keeps credential/private-material checks", async (t) => {
  const root = await scratchDir(t, "font-hardening-");
  const put = async (rel, content) => {
    const full = path.join(root, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content);
  };

  const licence = Buffer.from("MIT License\n");
  const realFont = await fs.readFile(path.join(repoRoot, "fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2"));
  const fakeFont = Buffer.from("not actually a font binary at all\n");
  const credFont = Buffer.concat([
    Buffer.from("wOF2"),
    Buffer.alloc(16, 0),
    Buffer.from("ghp_" + "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"),
  ]);
  const termFont = Buffer.concat([
    Buffer.from("wOF2"),
    Buffer.alloc(16, 0),
    Buffer.from(`embedded ${FORBIDDEN_TERMS[0]} metadata`),
  ]);
  const patternFont = Buffer.concat([
    Buffer.from("wOF2"),
    Buffer.alloc(16, 0),
    Buffer.from(`embedded ${FORBIDDEN_PATTERNS[0].sample} metadata`),
  ]);
  const markerFont = Buffer.concat([
    Buffer.from("wOF2"),
    Buffer.alloc(16, 0),
    Buffer.from(`embedded ${FORBIDDEN_PATTERNS[2].sample} tracking marker`),
  ]);
  const outsideTarget = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(256, 7)]);

  await put("fonts/fam/LICENSE.md", licence);
  await put("fonts/fam/woff2/real.woff2", realFont);
  await put("fonts/fam/woff2/fake.woff2", fakeFont);
  await put("fonts/fam/woff2/cred.woff2", credFont);
  await put("fonts/fam/woff2/term.woff2", termFont);
  await put("fonts/fam/woff2/pattern.woff2", patternFont);
  await put("fonts/fam/woff2/marker.woff2", markerFont);
  await put("outside/escaped.woff2", outsideTarget);
  await fs.symlink(
    path.join(root, "outside/escaped.woff2"),
    path.join(root, "fonts/fam/woff2/link.woff2"),
  );

  const files = [
    ["fam/woff2/real.woff2", realFont],
    ["fam/woff2/fake.woff2", fakeFont],
    ["fam/woff2/cred.woff2", credFont],
    ["fam/woff2/term.woff2", termFont],
    ["fam/woff2/pattern.woff2", patternFont],
    ["fam/woff2/marker.woff2", markerFont],
    ["fam/woff2/link.woff2", outsideTarget],
  ];

  await put(
    "fonts/manifest.json",
    JSON.stringify(
      {
        families: [
          {
            family: "Fam",
            licence: "fam/LICENSE.md",
            files: files.map(([rel, buf]) => ({ path: rel, sha256: sha256Hex(buf) })),
          },
        ],
      },
      null,
      2,
    ),
  );
  await put(
    "fonts/SHA256SUMS",
    [
      `${sha256Hex(licence)}  fam/LICENSE.md`,
      ...files.map(([rel, buf]) => `${sha256Hex(buf)}  ${rel}`),
    ].join("\n") + "\n",
  );

  // Clean real in-tree font passes.
  assert.deepEqual(await scanFiles(["fonts/fam/woff2/real.woff2"], { root }), []);

  // Listed file without font magic bytes is rejected (no exception granted).
  const fakeFindings = await scanFiles(["fonts/fam/woff2/fake.woff2"], { root });
  assert.ok(fakeFindings.some((f) => /font binary by extension/.test(f.problem)));

  // Symlink inside fonts/ resolving outside fonts/ is rejected even with matching checksum.
  const linkFindings = await scanFiles(["fonts/fam/woff2/link.woff2"], { root });
  assert.ok(linkFindings.some((f) => /font binary/.test(f.problem)));

  // Listed real fonts still run credential and private-material checks (both textOnly false and true).
  const credFindings = await scanFiles(["fonts/fam/woff2/cred.woff2"], { root });
  assert.ok(credFindings.some((f) => /credential/.test(f.problem)));
  const credTextOnlyFindings = await scanFiles(["fonts/fam/woff2/cred.woff2"], { root, textOnly: true });
  assert.ok(credTextOnlyFindings.some((f) => /credential/.test(f.problem)));

  const termFindings = await scanFiles(["fonts/fam/woff2/term.woff2"], { root });
  assert.ok(termFindings.some((f) => /forbidden term/.test(f.problem)));
  const termTextOnlyFindings = await scanFiles(["fonts/fam/woff2/term.woff2"], { root, textOnly: true });
  assert.ok(termTextOnlyFindings.some((f) => /forbidden term/.test(f.problem)));

  // Listed synthetic fonts containing NUL bytes + FORBIDDEN_PATTERNS (hostnames and
  // private tracking markers) must be flagged in BOTH normal and textOnly tracked-file modes.
  for (const rel of ["fonts/fam/woff2/pattern.woff2", "fonts/fam/woff2/marker.woff2"]) {
    const normalFindings = await scanFiles([rel], { root });
    assert.ok(normalFindings.some((f) => /forbidden term/.test(f.problem)), `${rel} (normal)`);
    const trackedFindings = await scanFiles([rel], { root, textOnly: true });
    assert.ok(trackedFindings.some((f) => /forbidden term/.test(f.problem)), `${rel} (textOnly)`);
  }
});

test("fonts/ directory symlink escaping the repository is rejected by both allow-list and scanner", async (t) => {
  const base = await scratchDir(t, "font-dir-symlink-");
  const repo = path.join(base, "repo");
  const externalFonts = path.join(base, "external-fonts");
  await fs.mkdir(repo, { recursive: true });
  await fs.mkdir(path.join(externalFonts, "fam/woff2"), { recursive: true });

  const licence = Buffer.from("MIT License\n");
  const font = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(256, 3)]);
  await fs.writeFile(path.join(externalFonts, "fam/LICENSE.md"), licence);
  await fs.writeFile(path.join(externalFonts, "fam/woff2/ok.woff2"), font);
  await fs.writeFile(
    path.join(externalFonts, "manifest.json"),
    JSON.stringify({
      families: [{ family: "Fam", licence: "fam/LICENSE.md", files: [{ path: "fam/woff2/ok.woff2", sha256: sha256Hex(font) }] }],
    }),
  );
  await fs.writeFile(
    path.join(externalFonts, "SHA256SUMS"),
    `${sha256Hex(licence)}  fam/LICENSE.md\n${sha256Hex(font)}  fam/woff2/ok.woff2\n`,
  );

  // Symlink repo/fonts -> ../external-fonts (outside the repository root).
  await fs.symlink(externalFonts, path.join(repo, "fonts"));

  const verified = await loadVerifiedFonts(repo);
  assert.equal(verified.size, 0, "symlinked fonts/ directory outside repo must yield an empty allow-list");

  for (const textOnly of [false, true]) {
    const findings = await scanFiles(["fonts/fam/woff2/ok.woff2"], { root: repo, textOnly });
    assert.ok(
      findings.some((f) => /font binary/.test(f.problem)),
      `symlinked fonts/ directory must be rejected (textOnly=${textOnly}), got ${JSON.stringify(findings)}`,
    );
  }
});

test("@font-face descriptor parser validates every src url including semicolons, comments, multiple urls and nested blocks", async (t) => {
  const root = await scratchDir(t, "font-face-parse-");
  const put = async (rel, content) => {
    const full = path.join(root, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content);
  };

  const licence = Buffer.from("MIT License\n");
  const okFont = Buffer.concat([Buffer.from("wOF2"), Buffer.alloc(256, 2)]);
  await put("fonts/fam/LICENSE.md", licence);
  await put("fonts/fam/woff2/ok.woff2", okFont);
  await put(
    "fonts/manifest.json",
    JSON.stringify({
      families: [{ family: "Fam", licence: "fam/LICENSE.md", files: [{ path: "fam/woff2/ok.woff2", sha256: sha256Hex(okFont) }] }],
    }),
  );
  await put(
    "fonts/SHA256SUMS",
    `${sha256Hex(licence)}  fam/LICENSE.md\n${sha256Hex(okFont)}  fam/woff2/ok.woff2\n`,
  );

  // Valid multi-source declaration with local() + comments (including between at-rule and brace) passes.
  await put(
    "fonts/valid.css",
    `@layer fonts { ${AT_FONT_FACE} /* c */ { font-family: "Fam"; src /* c */ : local("Fam"), /* comment */ url("./fam/woff2/ok.woff2") format("woff2"); } }\n`,
  );
  assert.deepEqual(await scanFiles(["fonts/valid.css"], { root }), []);

  await put(
    "fonts/valid.html",
    `<style>${AT_FONT_FACE} /* c */ { font-family: "Fam"; src: url("./fam/woff2/ok.woff2") format("woff2"); }</style>\n`,
  );
  assert.deepEqual(await scanFiles(["fonts/valid.html"], { root }), []);

  // Every invalid form must be rejected (CSS, HTML <style>, HTML/text with comments between @font-face and `{`).
  const invalidCases = [
    [
      "fonts/second-url-bad.css",
      `${AT_FONT_FACE} { font-family: "Fam"; src: url("./fam/woff2/ok.woff2") format("woff2"), url("https://cdn.example.test/extra.woff2") format("woff2"); }\n`,
    ],
    [
      "fonts/semicolon-in-url.css",
      `${AT_FONT_FACE} { font-family: "Fam"; src: url("https://cdn.example.test/font;v=1.woff2") format("woff2"); }\n`,
    ],
    [
      "fonts/multiple-src-decls.css",
      `${AT_FONT_FACE} { font-family: "Fam"; src: url("./fam/woff2/ok.woff2"); src: url("./fam/woff2/missing.woff2"); }\n`,
    ],
    [
      "fonts/commented-bad.css",
      `${AT_FONT_FACE} /* c */ { font-family: "Fam"; src /* d */ : /* ok */ url("https://cdn.example.test/bad.woff2"); }\n`,
    ],
    [
      "fonts/nested-layer-bad.css",
      `@layer fonts { ${AT_FONT_FACE} { font-family: "Fam"; src: url("../outside.woff2"); } }\n`,
    ],
    [
      "fonts/embedded.html",
      `<style>${AT_FONT_FACE} { font-family: "Fam"; src: url("https://cdn.example.test/a;b}c.woff2"); }</style>\n`,
    ],
    [
      "fonts/comment-before-brace-style.html",
      `<style>${AT_FONT_FACE} /* c */ { src: url(https://example.invalid/x.woff2) }</style>\n`,
    ],
    [
      "fonts/comment-before-brace-raw.html",
      `<div>${AT_FONT_FACE} /* c */ { src: url(https://example.invalid/x.woff2) }</div>\n`,
    ],
    [
      "fonts/comment-before-brace-multi-src.html",
      `<style>${AT_FONT_FACE} /* a */ /* b */ { src: url("./fam/woff2/ok.woff2"); src/* c */: url(https://example.invalid/x.woff2); }</style>\n`,
    ],
    [
      "fonts/comment-before-brace.js",
      `export const css = \`${AT_FONT_FACE} /* c */ { src: url(https://example.invalid/x.woff2) }\`;\n`,
    ],
  ];

  for (const [rel, content] of invalidCases) {
    await put(rel, content);
    const findings = await scanFiles([rel], { root });
    assert.ok(
      findings.some((f) => /font-face src/.test(f.problem)),
      `expected @font-face rejection for ${rel}, got ${JSON.stringify(findings)}`,
    );
  }
});

test("the forbidden list lives only in the scanner module", async () => {
  const files = gitFiles().filter((f) => f !== SELF && !f.startsWith("node_modules/") && /\.(md|mjs|js|json|ts|astro|css|html|yml|txt)$/.test(f));
  for (const file of files) {
    const text = await fs.readFile(path.join(repoRoot, file), "utf8");
    for (const term of FORBIDDEN_TERMS) assert.ok(!text.toLowerCase().includes(term.toLowerCase()), `${file} repeats a forbidden term`);
    for (const { pattern } of FORBIDDEN_PATTERNS) assert.ok(!pattern.test(text), `${file} repeats a forbidden pattern`);
  }
});

test("Telegram credentials are caught without classifying arbitrary base64 as secret", async () => {
  for (const content of [
    "TELEGRAM_SESSION=" + "1" + "A".repeat(150),
    "TELEGRAM_API_HASH: \"" + "b".repeat(32) + "\"",
    JSON.stringify({ session: "1" + "aB0_".repeat(40) }),
    JSON.stringify({ TELEGRAM_API_HASH: "c".repeat(32) }),
  ]) {
    await withFixture("telegram-secret.txt", content, async (rel) => {
      assert.ok((await scanFiles([rel])).some((f) => /credential/.test(f.problem)));
    });
  }
  for (const content of ["digest sha256-" + "B".repeat(44), "TELEGRAM_SESSION: ${{ secrets.TELEGRAM_SESSION }}", "TELEGRAM_API_HASH=short", JSON.stringify({ session: "fixture" })]) {
    await withFixture("telegram-public.txt", content, async (rel) => {
      assert.deepEqual(await scanFiles([rel]), []);
    });
  }
});

function buildOpenTypeNameTable(utf16Text) {
  const encoded = Buffer.from(utf16Text, "utf16le");
  encoded.swap16();
  const header = Buffer.alloc(6 + 12, 0);
  header.writeUInt16BE(0, 0); // format 0
  header.writeUInt16BE(1, 2); // count 1
  header.writeUInt16BE(18, 4); // storageOffset
  header.writeUInt16BE(3, 6); // platformID = Windows
  header.writeUInt16BE(1, 8); // encodingID = Unicode BMP (UTF-16BE)
  header.writeUInt16BE(0x0409, 10); // languageID
  header.writeUInt16BE(1, 12); // nameID = Family
  header.writeUInt16BE(encoded.length, 14);
  header.writeUInt16BE(0, 16); // string offset
  return Buffer.concat([header, encoded]);
}

function buildWoff2Fixture({ glyfBody, nameBody, postBody = Buffer.from("post ok"), metaXml = null, trailing = Buffer.alloc(0), totalSfntSizeOverride = null }) {
  const encodeBase128 = (value) => {
    const out = [value & 0x7f];
    let n = Math.floor(value / 128);
    while (n > 0) {
      out.push((n & 0x7f) | 0x80);
      n = Math.floor(n / 128);
    }
    return Buffer.from(out.reverse());
  };
  const compressed = brotliCompressSync(Buffer.concat([glyfBody, nameBody, postBody]));
  const metaCompressed = metaXml ? brotliCompressSync(metaXml) : Buffer.alloc(0);
  // Known WOFF2 tags: 10 = glyf (transformVersion=3 -> raw), 5 = name (transformVersion=0), 12 = post (transformVersion=0)
  const dir = Buffer.concat([
    Buffer.from([(3 << 6) | 10]),
    encodeBase128(glyfBody.length),
    Buffer.from([5]),
    encodeBase128(nameBody.length),
    Buffer.from([12]),
    encodeBase128(postBody.length),
  ]);
  const metaOffset = metaCompressed.length ? 48 + dir.length + compressed.length : 0;
  const totalLength = 48 + dir.length + compressed.length + metaCompressed.length + trailing.length;
  const header = Buffer.alloc(48, 0);
  header.write("wOF2", 0, "ascii");
  header.writeUInt32BE(0x00010000, 4);
  header.writeUInt32BE(totalLength, 8);
  header.writeUInt16BE(3, 12);
  header.writeUInt32BE(totalSfntSizeOverride ?? (glyfBody.length + nameBody.length + postBody.length), 16);
  header.writeUInt32BE(compressed.length, 20);
  if (metaCompressed.length) {
    header.writeUInt32BE(metaOffset, 28);
    header.writeUInt32BE(metaCompressed.length, 32);
    header.writeUInt32BE(metaXml.length, 36);
  }
  return Buffer.concat([header, dir, compressed, metaCompressed, trailing]);
}

test("WOFF2 scanner scans UTF-16BE name records, raw non-outline tables, Brotli extended metadata, trailing bytes, and rejects oversized expansion in both modes", async (t) => {
  const root = await scratchDir(t, "woff2-scan-");
  const put = async (rel, content) => {
    const full = path.join(root, rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content);
  };
  const licence = Buffer.from("MIT License\n");
  const cleanWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.from(`outline ${FORBIDDEN_PATTERNS[0].sample} bytes`),
    nameBody: buildOpenTypeNameTable("Hack Nerd Font Regular"),
    metaXml: Buffer.from("<metadata><uniqueid id=\"hack\"/></metadata>"),
  });
  const badUtf16NameWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.from("outline bytes"),
    nameBody: buildOpenTypeNameTable(`Family ${FORBIDDEN_TERMS[0]} Regular`),
  });
  const badPostWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.from("outline bytes"),
    nameBody: buildOpenTypeNameTable("Hack Nerd Font Regular"),
    postBody: Buffer.from(`post ${FORBIDDEN_TERMS[0]} glyph`),
  });
  const badExtendedMetaWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.from("outline bytes"),
    nameBody: buildOpenTypeNameTable("Hack Nerd Font Regular"),
    metaXml: Buffer.from(`<metadata><description>${FORBIDDEN_TERMS[0]}</description></metadata>`),
  });
  const badTrailingWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.from("outline bytes"),
    nameBody: buildOpenTypeNameTable("Hack Nerd Font Regular"),
    trailing: Buffer.from(`trailing ${FORBIDDEN_TERMS[0]} bytes`),
  });
  // Compressed small (< 3 MiB), expands above MAX_FONT_FILE_BYTES (3 MiB)
  const hugeExpandedWoff2 = buildWoff2Fixture({
    glyfBody: Buffer.alloc(16, 0),
    nameBody: buildOpenTypeNameTable("Hack Nerd Font Regular"),
    postBody: Buffer.concat([Buffer.alloc(MAX_FONT_FILE_BYTES + 1024, 0x41), Buffer.from(FORBIDDEN_TERMS[0])]),
  });
  assert.ok(hugeExpandedWoff2.length < MAX_FONT_FILE_BYTES, "compressed fixture stays under 3 MiB");

  const noTables = Buffer.from(cleanWoff2);
  noTables.writeUInt16BE(0, 12);
  const noCompressedStream = Buffer.from(cleanWoff2);
  noCompressedStream.writeUInt32BE(0, 20);
  const badCompressedStream = Buffer.from(cleanWoff2);
  const compressedEnd = badCompressedStream.readUInt32BE(28);
  const compressedStart = compressedEnd - badCompressedStream.readUInt32BE(20);
  badCompressedStream.fill(0xff, compressedStart, compressedEnd);

  const malformedFixtures = [
    ["truncated-header", cleanWoff2.subarray(0, 4), "truncated header"],
    ["stale-length", Buffer.concat([badUtf16NameWoff2, Buffer.alloc(1)]), "declared length does not match container"],
    ["no-tables", noTables, "no tables declared"],
    ["no-compressed-stream", noCompressedStream, "empty compressed table stream"],
    ["bad-compressed-stream", badCompressedStream, "compressed table stream failed bounded Brotli decompression"],
  ].map(([name, buffer, reason]) => [`hack-nerd-font/woff2-full/${name}.woff2`, buffer, reason]);

  const fixtures = [
    ["hack-nerd-font/woff2-full/HackNerdFont-Regular.woff2", cleanWoff2],
    ["hack-nerd-font/woff2-full/bad-utf16-name.woff2", badUtf16NameWoff2],
    ["hack-nerd-font/woff2-full/bad-post.woff2", badPostWoff2],
    ["hack-nerd-font/woff2-full/bad-ext-meta.woff2", badExtendedMetaWoff2],
    ["hack-nerd-font/woff2-full/bad-trailing.woff2", badTrailingWoff2],
    ["hack-nerd-font/woff2-full/huge-expanded.woff2", hugeExpandedWoff2],
    ...malformedFixtures,
  ];

  await put("fonts/hack-nerd-font/LICENSE.md", licence);
  for (const [rel, buf] of fixtures) await put(`fonts/${rel}`, buf);
  await put("ports/orca/dist/fonts/HackNerdFont-Regular.woff2", cleanWoff2);
  await put("ports/orca/dist/fonts/Other.woff2", cleanWoff2);

  await put(
    "fonts/manifest.json",
    JSON.stringify({
      families: [
        {
          family: "Hack Nerd Font",
          licence: "hack-nerd-font/LICENSE.md",
          files: fixtures.map(([rel, buf]) => ({ path: rel, sha256: sha256Hex(buf) })),
        },
      ],
    }),
  );
  await put(
    "fonts/SHA256SUMS",
    [
      `${sha256Hex(licence)}  hack-nerd-font/LICENSE.md`,
      ...fixtures.map(([rel, buf]) => `${sha256Hex(buf)}  ${rel}`),
    ].join("\n") + "\n",
  );

  for (const textOnly of [false, true]) {
    assert.deepEqual(
      await scanFiles([
        "fonts/hack-nerd-font/woff2-full/HackNerdFont-Regular.woff2",
        "ports/orca/dist/fonts/HackNerdFont-Regular.woff2",
      ], { root, textOnly }),
      [],
      `clean WOFF2 and exact Orca dist copy pass (textOnly=${textOnly})`,
    );
    for (const rel of [
      "fonts/hack-nerd-font/woff2-full/bad-utf16-name.woff2",
      "fonts/hack-nerd-font/woff2-full/bad-post.woff2",
      "fonts/hack-nerd-font/woff2-full/bad-ext-meta.woff2",
      "fonts/hack-nerd-font/woff2-full/bad-trailing.woff2",
    ]) {
      const findings = await scanFiles([rel], { root, textOnly });
      assert.ok(findings.some((f) => /forbidden term/.test(f.problem)), `${rel} caught (textOnly=${textOnly})`);
    }
    const hugeFindings = await scanFiles(["fonts/hack-nerd-font/woff2-full/huge-expanded.woff2"], { root, textOnly });
    assert.ok(hugeFindings.some((f) => /WOFF2 scan failed/.test(f.problem)), `oversized WOFF2 expansion rejected (textOnly=${textOnly})`);
    for (const [rel, , reason] of malformedFixtures) {
      const findings = await scanFiles([`fonts/${rel}`], { root, textOnly });
      assert.ok(findings.some((f) => f.problem === `WOFF2 scan failed: ${reason}`), `${rel} rejected (textOnly=${textOnly})`);
    }
    const unlistedOrcaFindings = await scanFiles(["ports/orca/dist/fonts/Other.woff2"], { root, textOnly });
    assert.ok(unlistedOrcaFindings.some((f) => /font binary/.test(f.problem)), `arbitrary Orca font name rejected (textOnly=${textOnly})`);
  }
});
