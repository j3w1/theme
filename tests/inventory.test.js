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

test("new 5.0 pairs cannot hide a dropped 4.x pair", () => {
  assert.equal(legacyPairs([{ fg: "color.v5.ink" }, { fg: "color.text.default" }]).length, 1);
});

test("a manifest entry needs a deleted file, a reason, whole counts and no duplicate", () => {
  for (const bad of [
    { ...gone, file: "spec/components/button.md" },
    { ...gone, file: "" },
    { ...gone, reason: " " },
    { ...gone, pairs: -1 },
    { ...gone, anchors: 0.5 },
  ]) {
    assert.throws(() => assertInventory("pairs", counts.pairs - 1, withEntry(bad)), /inventory-deletions\.json/, JSON.stringify(bad));
  }
  const twice = { ...manifest, deletions: [...manifest.deletions, gone, gone] };
  assert.throws(() => assertInventory("pairs", counts.pairs - 2, twice), /inventory-deletions\.json/);
});
