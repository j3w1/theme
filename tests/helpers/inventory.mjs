import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { readJson, repoRoot } from "../../scripts/lib/fs.mjs";

const MANIFEST = "tests/fixtures/inventory-deletions.json";

export const readInventoryManifest = () => readJson(MANIFEST);

export const legacyPairs = (pairs) => pairs.filter((pair) => !pair.fg.startsWith("color.v5."));

// The 4.x inventory shrinks only through the manifest: the PR that deletes a
// 4.x file adds { file, pairs, anchors, reason } there. A planned change that
// deletes no file edits the baseline there and in tests/inventory.test.js.
export function assertInventory(kind, count, { baseline, deletions }) {
  const files = new Set();
  let deleted = 0;
  for (const entry of deletions) {
    const { file, reason } = entry;
    const name = `${MANIFEST}: ${JSON.stringify(entry)}`;
    assert.ok(typeof file === "string" && file.startsWith("spec/") && path.posix.normalize(file) === file, `${name} needs a plain spec/ path`);
    assert.ok(!existsSync(path.join(repoRoot, file)), `${name} names a file that still exists`);
    assert.ok(!files.has(file), `${name} is listed twice`);
    assert.ok(typeof reason === "string" && reason.trim(), `${name} needs a reason`);
    for (const key of ["pairs", "anchors"]) {
      assert.ok(Number.isInteger(entry[key]) && entry[key] >= 0, `${name} needs a whole number of ${key}`);
    }
    files.add(file);
    deleted += entry[kind];
  }
  const expected = baseline[kind] - deleted;
  const hint = count < expected
    ? "restore them, or record the deleted file as { file, pairs, anchors, reason }"
    : "an entry counts too many, or the change added some";
  assert.equal(count, expected, `expected ${expected} 4.x ${kind}, got ${count}: ${hint} (${MANIFEST})`);
}
