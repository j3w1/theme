import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import path from "node:path";
import test from "node:test";
import { parse as parseYaml } from "yaml";
import { parseCliArgs, scanRelease } from "../scripts/ci/release-dry-run.mjs";
import { checkBuilt, checkSources, loadRetired, MAX_PACKAGE_BYTES, publishedName, retiredIn, scanArea, validateRetired } from "../scripts/lib/release-scan.mjs";
import { withScratch } from "./helpers/scratch.mjs";
import { defaultTokens } from "./helpers/tokens.mjs";

const list = {
  colours: { "#0c0909": "old canvas", "#ff7a66": "old coral" },
  names: ["--old-gap-*", "@j3w1/ui/old-helper"],
  assets: ["components/old.json"],
  exceptions: [],
};
const has = (file, content) => [...retiredIn(file, Buffer.isBuffer(content) ? content : Buffer.from(content), list)];
const put = async (root, files) => {
  for (const [file, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), content);
  }
};

test("the committed list is valid and every retired colour is found in its own spelling", async () => {
  const real = await loadRetired();
  assert.deepEqual(validateRetired(real), []);
  assert.equal(Object.keys(real.colours).length, 40);
  for (const c of Object.keys(real.colours)) assert.deepEqual([...retiredIn("a.css", Buffer.from(`a{color:${c}}`), real)], [c]);
});

test("the committed list finds the 4.x names and none of the names 5.0 ships", async () => {
  const real = await loadRetired();
  const names = (text) => [...retiredIn("a.css", Buffer.from(text), real)];
  for (const name of ["--color-text-default", "--color-surface-canvas", "--color-primitive-ansi-4", "--color-interaction-focus-ring", "--space-32", "--font-size-code", "--focus-ring", "--z-dialog", "color.text.default", "color.primitive.ink.0", "font.size.code", "icon.stroke"]) {
    assert.equal(names(`x: ${name};`).length, 1, name);
  }
  const live = Object.keys(await defaultTokens());
  assert.deepEqual(names(live.join("\n")), [], "a live token path is on the list");
  const css = (await fs.readFile("exports/tokens.css", "utf8")).match(/--[\w-]+(?=:)/g);
  assert.ok(css.length >= 330);
  assert.deepEqual(names(css.join("\n")), [], "a live custom property is on the list");
});

test("no committed exception has an end; two colours stay for the app themes and the decision log keeps its text", async () => {
  const { exceptions } = await loadRetired();
  assert.deepEqual(exceptions.filter((e) => e.until), []);
  const kept = ["#3d0c0a", "#a3676b"]; // color.v5.message-own-app (D-093) and color.v5.peer-name-app (D-094)
  for (const e of exceptions) {
    if (e.file === "exports/theme.full.md") continue; // carries spec/decisions.md
    assert.ok(e.values.every((v) => kept.includes(v)), `${e.file}: ${e.values}`);
  }
});

test("a retired colour is found in every format the release writes", () => {
  for (const [file, text] of [
    ["a.css", "a{color:#FF7A66}"],
    ["a.css", "a{color:#ff7a6680}"],
    ["a.xaml", "<Brush Color=\"#80FF7A66\"/>"],
    ["a.css", "a{color:rgb(255, 122, 102)}"],
    ["a.css", "a{color:rgba(255 122 102 / 50%)}"],
    ["a.cpp", "RGB(255,122,102)"],
    ["a.cpp", "Color::FromArgb(255, 255, 122, 102)"],
    ["a.cpp", "{L\"SolidBackgroundFillColorBaseBrush\",{255,255,122,102},L\"x\"}"],
    ["a.css", "a{background:url(\"data:image/svg+xml,%3Csvg fill='%23FF7A66'/%3E\")}"],
    ["config", "background = ff7a66\n"],
    ["a.zsh", "export LS_COLORS=\"ln=38;2;255;122;102:di=1\""],
    ["a.js", "const accent=[255, 122, 102]"],
    ["a.cpp", "{\\\"accent\\\":\\\"ff7a66\\\"}"],
    ["a.json", "{\"accent\":\"ff7a66\"}"],
    ["a.cpp", "0xFFFF7A66"],
    ["a.cpp", "0x00667aff"],
    ["a.reg", "\"Accent\"=dword:ff667aff"],
    ["j3w1.theme", "Background=255 122 102\r\n"],
    ["j3w1.attheme", `dialogText=${0xffff7a66 | 0}\n`],
  ]) assert.deepEqual(has(file, text), ["#ff7a66"], `${file}: ${text}`);
  assert.deepEqual(has("a.cur", Buffer.from([0, 0, 0x66, 0x7a, 0xff, 0xff])), ["#ff7a66"], "bitmap pixels are blue, green, red");
});

test("other colours, longer hex strings and image data are not hits", () => {
  for (const [file, text] of [
    ["a.css", "a{color:#ff7a67}"],
    ["a.css", "a{color:#667aff}"],
    ["a.js", "const id = \"#ff7a66ab12\""],
    ["a.js", "const digest = \"sha-ff7a66\""],
    ["a.js", "const sizes=[255, 122, 102, 4]"],
    ["a.cpp", "RECT r{0,122,102,255};"],
    ["a.svg", "<path d=\"M12 9 9 3\"/>"],
    ["a.png", "#ff7a66"],
  ]) assert.deepEqual(has(file, text), [], `${file}: ${text}`);
});

test("a retired name and a retired file are found, their neighbours are not", () => {
  assert.deepEqual(has("a.css", ":root{--old-gap-large:2px}"), ["--old-gap-*"]);
  assert.deepEqual(has("a.css", ":root{--very--old-gap-large:2px}"), []);
  assert.deepEqual(has("a.js", "import \"@j3w1/ui/old-helper\""), ["@j3w1/ui/old-helper"]);
  assert.deepEqual(has("a.js", "import \"@j3w1/ui/old-helper-two\""), []);
  assert.deepEqual(has("exports/components/old.json", "{}"), ["components/old.json"]);
  assert.deepEqual(has("exports/components/very-old.json", "{}"), []);
});

test("an exception covers one value in one file and fails when it is stale", () => {
  const files = [{ file: "assets/style.Ab3_-9xZ.css", buffer: Buffer.from("a{color:#ff7a66}") }];
  const exception = { area: "site", file: "assets/style.css", values: ["#ff7a66"], reason: "test" };
  assert.equal(publishedName(files[0].file), "assets/style.css");
  assert.deepEqual(scanArea("site", files, { ...list, exceptions: [exception] }), { area: "site", scanned: 1, hits: [], stale: [] });
  assert.equal(scanArea("package", files, { ...list, exceptions: [exception] }).hits.length, 1, "an exception holds in its own area only");
  const stale = scanArea("site", files, { ...list, exceptions: [{ ...exception, values: ["#ff7a66", "#0c0909"] }] });
  assert.deepEqual(stale.stale, [{ area: "site", file: "assets/style.css", value: "#0c0909" }]);
});

test("the list refuses wildcards, unknown values and exceptions without a reason", () => {
  const problems = (exception) => validateRetired({ ...list, exceptions: [exception] }).join("\n");
  const good = { area: "ports", file: "ports/x/dist/a.json", values: ["#ff7a66"], reason: "test" };
  assert.equal(problems(good), "");
  assert.match(problems({ ...good, file: "ports/x/dist/*" }), /no wildcard/);
  assert.match(problems({ ...good, file: "ports/x/dist/" }), /no wildcard/);
  assert.match(problems({ ...good, values: ["#123456"] }), /#123456 is not on the list/);
  assert.match(problems({ ...good, values: [] }), /needs values/);
  assert.match(problems({ ...good, reason: " " }), /needs a reason/);
  assert.match(problems({ ...good, until: "later" }), /issue number/);
  assert.match(problems({ ...good, area: "docs" }), /unknown area/);
});

test("a built tree fails on a planted colour, name, file, stale exception or private term", async () => {
  const run = (files, exceptions = []) => withScratch("j3w1-release-scan-", async (root) => {
    await put(root, files);
    return checkBuilt("package", root, { ...list, exceptions });
  });
  const clean = { "dist/index.js": "export const a = 1;" };
  assert.deepEqual(await run(clean), { scanned: 1 });
  await assert.rejects(run({ ...clean, "dist/a.css": "a{color:#ff7a66}" }), /package: dist\/a\.css #ff7a66/);
  await assert.rejects(run({ ...clean, "dist/a.css": "a{gap:var(--old-gap-s)}" }), /package: dist\/a\.css --old-gap-\*/);
  await assert.rejects(run({ ...clean, "components/old.json": "{}" }), /package: components\/old\.json/);
  await assert.rejects(run(clean, [{ area: "package", file: "dist/index.js", values: ["#ff7a66"], reason: "test" }]), /match nothing any more[^]*dist\/index\.js #ff7a66/);
  await assert.rejects(run({ ...clean, "dist/a.js": `// ghp_${"a".repeat(24)}` }), /Private material[^]*dist\/a\.js: matches credential pattern/);
  await assert.rejects(run({}), /no files in the built package/);
});

test("the built site may hold only fonts that are byte for byte a listed one, and point only to them", async () => {
  const font = await fs.readFile("fonts/hack-nerd-font/woff2/HackNerdFont-Regular.woff2");
  const changed = Buffer.from(font);
  changed[changed.length - 1] ^= 1;
  // Built from pieces: the repository scan reads this file too.
  const css = (url) => `${"@" + "font-face"}{font-family:"Hack Nerd Font";src:url(${url}) format("woff2")}`;
  const run = (area, files) => withScratch("j3w1-release-scan-", async (root) => {
    await put(root, files);
    return checkBuilt(area, root, list);
  });
  const name = "assets/HackNerdFont-Regular.BfghRi27.woff2";
  const own = "/theme/assets/HackNerdFont-Regular.BfghRi27.woff2";
  assert.deepEqual(await run("site", { [name]: font, "assets/style.CE6FF04B.css": css(own) }), { scanned: 2 });
  assert.deepEqual(await run("site", { [name]: font, "assets/style.CE6FF04B.css": css("./HackNerdFont-Regular.BfghRi27.woff2") }), { scanned: 2 });
  await assert.rejects(run("site", { [name]: changed }), /font binary by extension/);
  await assert.rejects(run("site", { "assets/readme.txt": changed }), /font binary by magic bytes/);
  for (const url of ["/theme/assets/Other.woff2", "/other/assets/HackNerdFont-Regular.BfghRi27.woff2", `/\t/example.com${own}`, "https://example.com/assets/HackNerdFont-Regular.BfghRi27.woff2", `//example.com${own}`]) {
    await assert.rejects(run("site", { [name]: font, "assets/style.CE6FF04B.css": css(url) }), /font-face src/, url);
  }
  await assert.rejects(run("site", { [name]: changed, "assets/style.CE6FF04B.css": css(own) }), /font-face src/);
  await assert.rejects(run("package", { "dist/HackNerdFont-Regular.woff2": font }), /font binary by extension/);
});

test("exports and ports are reported on a normal run and fail a release, as does an exception with an end", async () => {
  await withScratch("j3w1-release-scan-", async (root) => {
    await put(root, { "exports/a.json": "{\"c\":\"#ff7a66\"}", "ports/x/dist/a.json": "{\"c\":\"#0c0909\"}", "ports/x/README.md": "#0c0909" });
    const summary = await checkSources(list, { root });
    assert.match(summary[0], /^exports: 1 files, 1 retired values left \(exports\/a\.json 1\)$/);
    assert.match(summary[1], /^ports: 1 files, 1 retired values left \(ports\/x 1\)$/);
    await assert.rejects(checkSources(list, { root, release: true }), /exports: exports\/a\.json #ff7a66[^]*ports: ports\/x\/dist\/a\.json #0c0909/);

    const kept = [
      { area: "exports", file: "exports/a.json", values: ["#ff7a66"], reason: "test" },
      { area: "ports", file: "ports/x/dist/a.json", values: ["#0c0909"], reason: "test" },
    ];
    await assert.doesNotReject(checkSources({ ...list, exceptions: kept }, { root, release: true }));
    await assert.rejects(
      checkSources({ ...list, exceptions: [{ ...kept[0], values: ["#0c0909"] }] }, { root }),
      /match nothing any more[^]*exports: exports\/a\.json #0c0909/,
      "a stale exception fails on a normal run too",
    );
    const temporary = { area: "package", file: "dist/a.css", values: ["#0c0909"], reason: "test", until: "#12" };
    await assert.rejects(checkSources({ ...list, exceptions: [...kept, temporary] }, { root, release: true }), /cannot keep an exception that has an end[^]*dist\/a\.css until #12/);
  });
});

test("a package over the size limit fails", async () => {
  await withScratch("j3w1-release-scan-", async (root) => {
    const tarballPath = path.join(root, "big.tgz");
    await fs.writeFile(tarballPath, Buffer.alloc(MAX_PACKAGE_BYTES + 1));
    await assert.rejects(scanRelease({ tarballPath }), /the limit is 2097152/);
  });
});

test("the release job names its tag, so its scan is strict and cannot be skipped", async () => {
  const { jobs } = parseYaml(await fs.readFile(".github/workflows/ci.yml", "utf8"));
  const steps = jobs.release.steps;
  const verify = steps.findIndex((s) => /release-dry-run\.mjs --tag "\$\{GITHUB_REF_NAME\}"/.test(s.run ?? "") && !s.run.includes("--sync-github-release"));
  assert.ok(verify >= 0, "the release job verifies the pack with --tag");
  assert.equal(steps[verify].if, undefined);
  assert.equal(steps[verify]["continue-on-error"], undefined);
  const create = steps.findIndex((s) => s.run?.includes("gh release create"));
  assert.ok(create >= 0 && verify < create, "it runs before the GitHub release, and so before npm");
});

test("only a named tag makes the scan a release check, also in the release job's dry run", () => {
  assert.equal(parseCliArgs(["--dry-run"], { GITHUB_REF_NAME: "v5.0.0" }).release, false);
  assert.equal(parseCliArgs(["--tag", "v5.0.0"], {}).release, true);
  assert.equal(parseCliArgs(["--tag", "v5.0.0", "--dry-run"], {}).release, true);
});
