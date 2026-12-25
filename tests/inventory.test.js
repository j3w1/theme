import assert from "node:assert/strict";
import test from "node:test";
import { readJson, readText } from "../scripts/lib/fs.mjs";
import { assertInventory, legacyPairs, readInventoryManifest } from "./helpers/inventory.mjs";

const RETIRED_ANCHORS = 10; // listed in tests/site-links.test.js next to the fixture
const counts = {
  pairs: legacyPairs((await readJson("exports/contrast.json")).pairs).length,
  anchors: (await readText("tests/fixtures/reference-anchors.txt")).split(/\r?\n/).filter((line) => line.trim()).length + RETIRED_ANCHORS,
};
const manifest = await readInventoryManifest();
const gone = { file: "spec/components/deleted-example.md", pairs: 1, anchors: 1, reason: "Example deletion" };
const withEntry = (entry) => ({ ...manifest, deletions: [...manifest.deletions, entry] });

for (const kind of ["pairs", "anchors"]) {
  test(`the 4.x ${kind} inventory matches the baseline minus the deletions manifest`, () => {
    assertInventory(kind, counts[kind], manifest);
  });

  test(`one dropped 4.x ${kind.slice(0, -1)} outside the manifest fails`, () => {
    assert.throws(() => assertInventory(kind, counts[kind] - 1, manifest), /inventory-deletions\.json/);
  });

  test(`a recorded deletion allows exactly its own 4.x ${kind}`, () => {
    assertInventory(kind, counts[kind] - 1, withEntry(gone));
    assert.throws(() => assertInventory(kind, counts[kind] - 2, withEntry(gone)), /inventory-deletions\.json/);
    assert.throws(() => assertInventory(kind, counts[kind], withEntry(gone)), /inventory-deletions\.json/);
  });
}

// The baseline was 942 pairs. The 79 spec/contrast.json pairs on 4.x roles went
// with those roles (D-095); the terminal text pair is the one left.
test("the 4.x baseline is fixed", () => {
  assert.deepEqual(manifest.baseline, { pairs: 863, anchors: 1100 });
});

test("new 5.0 pairs cannot hide a dropped 4.x pair", () => {
  assert.equal(legacyPairs([{ fg: "color.v5.ink" }, { fg: "color.terminal.fg" }]).length, 1);
});

test("a manifest entry needs a deleted file, a reason, whole counts and no duplicate", () => {
  for (const [change, message] of [
    [{ file: "spec/contrast.json" }, /still exists/],
    [{ file: "" }, /needs a plain spec\/ path/],
    [{ file: "./spec/components/deleted-example.md" }, /needs a plain spec\/ path/],
    [{ file: "spec/../spec/components/deleted-example.md" }, /needs a plain spec\/ path/],
    [{ reason: " " }, /needs a reason/],
    [{ pairs: -1 }, /needs a whole number of pairs/],
    [{ anchors: 0.5 }, /needs a whole number of anchors/],
  ]) {
    assert.throws(() => assertInventory("pairs", counts.pairs - 1, withEntry({ ...gone, ...change })), message, JSON.stringify(change));
  }
  const twice = { ...manifest, deletions: [...manifest.deletions, gone, gone] };
  assert.throws(() => assertInventory("pairs", counts.pairs - 2, twice), /listed twice/);
});
