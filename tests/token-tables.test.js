import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import { parseFragment } from "parse5";
import { buildTokenTables } from "../scripts/lib/exports.mjs";
import { walkMarkup } from "../scripts/lib/markup.mjs";
import { eligibilityText } from "../scripts/lib/eligibility.mjs";
import { readJson, readText, repoRoot, sha256 } from "../scripts/lib/fs.mjs";
import { tokensGenerator } from "../scripts/lib/generators.mjs";
import { cssVar, loadProfiles } from "../scripts/lib/tokens.mjs";
import { validateTokens } from "../scripts/lib/validators.mjs";

const file = "exports/token-tables/default.md";
const processor = await createMarkdownProcessor();
const textOf = (node) => node.nodeName === "#text" ? node.value : (node.childNodes ?? []).map(textOf).join("");

const assertTables = async (markdown, tokens) => {
  const rows = [];
  const { code } = await processor.render(markdown);
  walkMarkup(parseFragment(code), (node) => {
    if (node.tagName !== "tr") return;
    const cells = node.childNodes.filter((cell) => cell.tagName === "td");
    if (cells.length) rows.push(cells.map(textOf));
  });
  const expected = Object.entries(tokens).filter(([, token]) =>
    ["use", "use-and-report"].includes(token.eligibility.action));
  assert.equal(rows.length, expected.length);
  for (const [path, token] of expected) {
    assert.deepEqual(rows.find(([role]) => role === path),
      [path, cssVar(path), token.css, token.status, eligibilityText(token.eligibility)], path);
  }
};

test("token tables cover exactly the usable default roles and their decision IDs", async () => {
  const resolved = await readJson("exports/tokens.resolved.json");
  const markdown = await readText(file);
  assert.ok(markdown.includes(sha256(await readText("exports/tokens.resolved.json"))));
  await assertTables(markdown, resolved.profiles[resolved.defaultProfile].tokens);
});

test("GFM preserves font punctuation and rejects changes to any cell or row count", async () => {
  const resolved = await readJson("exports/tokens.resolved.json");
  const profile = resolved.profiles[resolved.defaultProfile];
  const role = "font.family.mono";
  profile.tokens = { [role]: { ...profile.tokens[role], css: '"Studio | `Mono`"' } };
  const markdown = buildTokenTables(resolved, "fixture");
  await assertTables(markdown, profile.tokens);
  const row = markdown.split("\n").find((line) => line.startsWith("| `"));
  const cells = row.split(" | ");
  assert.equal(cells.length, 5);
  for (const index of cells.keys()) {
    const altered = cells.with(index, index === 0 ? "| changed" : index === 4 ? "changed |" : "changed");
    await assert.rejects(assertTables(markdown.replace(row, altered.join(" | ")), profile.tokens), assert.AssertionError);
  }
  for (const replacement of ["", [row, row].join("\n")]) {
    await assert.rejects(assertTables(markdown.replace(row, replacement), profile.tokens), assert.AssertionError);
  }
});

test("the token generator reports stale tables without rewriting them", async () => {
  const manifest = await readJson("theme.json");
  const profiles = await loadProfiles(manifest);
  const defaultId = manifest.profiles.find((profile) => profile.default).id;
  const check = () => tokensGenerator.run({ manifest, profiles, defaultId, check: true });
  const before = await readText(file);
  assert.deepEqual((await check()).changed, []);
  manifest.version += "-fixture";
  assert.ok((await check()).changed.includes(file));
  assert.equal(await readText(file), before);
});

test("the token generator reports a retired table even when its bytes are valid", async (t) => {
  const manifest = await readJson("theme.json");
  const profiles = await loadProfiles(manifest);
  const defaultId = manifest.profiles.find((profile) => profile.default).id;
  const dir = "exports/token-tables";
  const fixture = await fs.mkdtemp(join(tmpdir(), "token-tables-"));
  t.after(() => fs.rm(fixture, { recursive: true, force: true }));
  const retired = "retired.md";
  await fs.writeFile(join(fixture, retired), buildTokenTables(await readJson("exports/tokens.resolved.json"), "fixture"));
  const readdir = fs.readdir;
  t.mock.method(fs, "readdir", (path, options) =>
    readdir(path === join(repoRoot, dir) ? fixture : path, options));
  const result = await tokensGenerator.run({ manifest, profiles, defaultId, check: true });
  assert.deepEqual(result.orphans, [`${dir}/${retired}`]);
  await fs.access(join(fixture, retired));
});

for (const family of ["Studio \\| Pipe", "Studio \\ Mono", "Studio\nMono", "Studio\rMono"]) {
  test(`token tables reject an unsafe font family ${JSON.stringify(family)} with its role and value`, async (t) => {
    const manifest = await readJson("theme.json");
    const source = "tokens/foundations.tokens.json";
    const foundations = await readJson(source);
    foundations.font.family.mono.$value = [family];
    const readFile = fs.readFile;
    t.mock.method(fs, "readFile", async (path, options) =>
      path === join(repoRoot, source) ? JSON.stringify(foundations) : readFile(path, options));
    const { profiles, defaultId } = await validateTokens({ manifest });
    await assert.rejects(tokensGenerator.run({ manifest, profiles, defaultId, check: true }), {
      message: `Unsafe token table value for font.family.mono: ${JSON.stringify(`"${family}"`)}`,
    });
  });
}
