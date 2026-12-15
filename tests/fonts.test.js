import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import test from "node:test";
import { listFiles, repoRoot } from "../scripts/lib/fs.mjs";
import { FONT_EXTENSIONS, loadVerifiedFonts, MAX_FONT_FILE_BYTES } from "../scripts/lib/private-material.mjs";

const sha256Hex = (buf) => createHash("sha256").update(buf).digest("hex");

test("fonts/SHA256SUMS covers every file under fonts/ and matches its exact bytes", async () => {
  const sumsText = await fs.readFile(path.join(repoRoot, "fonts/SHA256SUMS"), "utf8");
  const lines = sumsText.split(/\r?\n/).filter(Boolean);
  assert.ok(lines.length >= 34, `expected at least 34 entries in fonts/SHA256SUMS, got ${lines.length}`);

  const sums = new Map();
  for (const line of lines) {
    const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
    assert.ok(match, `invalid SHA256SUMS line: ${line}`);
    sums.set(match[2], match[1]);
  }

  const actual = (await listFiles("fonts"))
    .map((f) => f.slice("fonts/".length))
    .filter((f) => f !== "SHA256SUMS")
    .sort();
  assert.deepEqual([...sums.keys()].sort(), actual);

  for (const [rel, expected] of sums) {
    const bytes = await fs.readFile(path.join(repoRoot, "fonts", rel));
    assert.equal(sha256Hex(bytes), expected, rel);
    if (FONT_EXTENSIONS.includes(path.extname(rel).toLowerCase())) {
      assert.ok(bytes.length <= MAX_FONT_FILE_BYTES, `${rel} exceeds 3 MB`);
    }
  }
});

test("fonts/manifest.json agrees with fonts/SHA256SUMS, carries licences, and covers every font binary", async () => {
  const manifest = JSON.parse(await fs.readFile(path.join(repoRoot, "fonts/manifest.json"), "utf8"));
  const verified = await loadVerifiedFonts(repoRoot);
  const actualFonts = (await listFiles("fonts"))
    .filter((f) => FONT_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .sort();
  assert.deepEqual([...verified.keys()].sort(), actualFonts);

  for (const family of manifest.families) {
    assert.ok(family.licence, `${family.family} missing licence`);
    const stat = await fs.stat(path.join(repoRoot, "fonts", family.licence));
    assert.ok(stat.isFile() && stat.size > 0, `${family.licence} missing or empty`);
  }
});

test("fonts/fonts.css references only relative, listed WOFF2 files in fonts/", async () => {
  const css = await fs.readFile(path.join(repoRoot, "fonts/fonts.css"), "utf8");
  const verified = await loadVerifiedFonts(repoRoot);
  const urls = [...css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 10, `expected at least 10 @font-face urls, got ${urls.length}`);
  for (const url of urls) {
    assert.ok(url.startsWith("./"), `expected relative url starting with ./: ${url}`);
    const resolved = path.posix.normalize(path.posix.join("fonts", url));
    assert.ok(verified.has(resolved), `url does not resolve to a verified font: ${url} -> ${resolved}`);
  }
});
