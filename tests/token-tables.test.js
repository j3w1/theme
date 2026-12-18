import assert from "node:assert/strict";
import test from "node:test";
import { eligibilityText } from "../scripts/lib/eligibility.mjs";
import { readJson, readText, sha256 } from "../scripts/lib/fs.mjs";
import { tokensGenerator } from "../scripts/lib/generators.mjs";
import { cssVar, loadProfiles } from "../scripts/lib/tokens.mjs";

test("token tables cover exactly the usable default roles and their decision IDs", async () => {
  const resolved = await readJson("exports/tokens.resolved.json");
  const { tokens } = resolved.profiles[resolved.defaultProfile];
  const markdown = await readText("exports/tokens.md");
  assert.ok(markdown.includes(sha256(await readText("exports/tokens.resolved.json"))));
  const rows = markdown.split("\n").filter((line) => line.startsWith("| `"));
  const expected = Object.entries(tokens).filter(([, token]) =>
    ["use", "use-and-report"].includes(token.eligibility.action));
  assert.equal(rows.length, expected.length);
  for (const [path, token] of expected) {
    const row = `| \`${path}\` | \`${cssVar(path)}\` | \`${token.css}\` | ${token.status} | ${eligibilityText(token.eligibility)} |`;
    assert.ok(rows.includes(row), path);
  }
});

test("the token generator reports stale tables without rewriting them", async () => {
  const manifest = await readJson("theme.json");
  const profiles = await loadProfiles(manifest);
  const defaultId = manifest.profiles.find((profile) => profile.default).id;
  const check = () => tokensGenerator.run({ manifest, profiles, defaultId, check: true });
  const file = "exports/tokens.md";
  const before = await readText(file);
  assert.deepEqual((await check()).changed, []);
  manifest.version += "-fixture";
  assert.ok((await check()).changed.includes(file));
  assert.equal(await readText(file), before);
});
