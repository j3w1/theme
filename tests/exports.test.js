import assert from "node:assert/strict";
import test from "node:test";
import { listFiles, readJson, readText, sha256, stableJson } from "../scripts/lib/fs.mjs";
import { digestLedger } from "../scripts/lib/digest-ledger.mjs";
import { loadManifest } from "../scripts/lib/validators.mjs";

// Drift checking runs once in the `check` CI job (`pnpm run generate` + `git status`).

test("exports carry the version, no timestamps, no commit hashes, and no main URLs", async () => {
  const manifest = await loadManifest();
  const uiPkg = await readJson("packages/ui/package.json");
  assert.equal(uiPkg.version, manifest.version, "@j3w1/ui and the theme share one version");
  for (const file of await listFiles("exports")) {
    const text = await readText(file);
    if (file.endsWith(".json")) {
      const json = JSON.parse(text);
      assert.equal(json.version, manifest.version, file);
    } else if (!file.endsWith(".css")) {
      assert.ok(text.includes(manifest.version), `${file} lacks the version`);
    }
    assert.doesNotMatch(text, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, `${file} contains a timestamp`);
    assert.doesNotMatch(text, /raw\.githubusercontent\.com\/j3w1\/theme\/main\//, `${file} links to main`);
  }
});

test("digests cover every export and match the bytes", async () => {
  const manifest = await readJson("theme.json");
  const digests = await digestLedger(manifest, { release: true });
  const files = (await listFiles("exports")).filter((f) => f !== "exports/digests.json");
  assert.deepEqual(Object.keys(digests.files).sort(), files);
  for (const [file, digest] of Object.entries(digests.files)) assert.equal(sha256(await readText(file)), digest, file);
  // Committed: the short ledger, or the full one on a release commit.
  const committed = await readText("exports/digests.json");
  assert.ok([await digestLedger(manifest), digests].some((ledger) => committed === stableJson(ledger)), "exports/digests.json is neither the exact short nor the exact release ledger");
});

test("resolved tokens and the css sheet agree, and the sheet exposes roles as custom properties", async () => {
  const resolved = await readJson("exports/tokens.resolved.json");
  const css = await readText("exports/tokens.css");
  for (const [path, token] of Object.entries(resolved.profiles.default.tokens)) {
    assert.match(css, new RegExp(`--${path.replaceAll(".", "-")}: ${token.css.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")};`), path);
  }
  assert.deepEqual(Object.keys(resolved.profiles), ["default"]);
  assert.doesNotMatch(css, /data-profile/, "one profile needs no switch");
});

test("the compact export stays under 300 lines and names the approved profile only", async () => {
  const compact = await readText("exports/theme.compact.md");
  assert.ok(compact.split("\n").length <= 300);
  assert.match(compact, /profile: default/);
  assert.match(compact, /Selection is a fill; focus is a ring/);
});

test("llms.txt points at the tag for the current version", async () => {
  const manifest = await loadManifest();
  const llms = await readText("exports/llms.txt");
  assert.match(llms, new RegExp(`/j3w1/theme/v${manifest.version.replace(/\./g, "\\.")}/agents/consume\\.md`));
});
