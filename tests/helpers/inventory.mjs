import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { readJson, repoRoot } from "../../scripts/lib/fs.mjs";

export const readInventoryManifest = () => readJson("tests/fixtures/inventory-deletions.json");

export const legacyPairs = (pairs) => pairs.filter((pair) => !pair.fg.startsWith("color.v5."));

// Today's floors, kept until the manifest check replaces them.
export function assertInventory(kind, count) {
  assert.ok(count >= { pairs: 929, anchors: 1100 }[kind], `expected full 4.x ${kind} inventory, got ${count}`);
}
