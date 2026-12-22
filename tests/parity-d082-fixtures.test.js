import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { PNG } from "pngjs";

test("D-082 has exactly 15 paired reference crops with measured sizes and counts", () => {
  const kits = new URL("../packages/ui/tests/parity/d082/", import.meta.url);
  const references = new URL("../references/d082/", import.meta.url);
  const rows = JSON.parse(readFileSync(new URL("captures.json", kits)));
  const keys = Object.keys(rows);
  assert.equal(keys.length, 15);
  for (const [id, count] of [["j3graph", 11], ["j3documentgallery", 3], ["j3splitbutton", 1]]) {
    assert.equal(keys.filter(key => key.startsWith(id + "/")).length, count);
  }
  const stems = keys.map(key => key.replaceAll("/", "_"));
  assert.deepEqual(readdirSync(references).sort(), ["provenance.json", ...stems.map(s => s + ".png")].sort());
  assert.deepEqual(readdirSync(kits).sort(), ["captures.json", ...stems.map(s => s + ".rgba.gz")].sort());
  for (const [key, row] of Object.entries(rows)) {
    assert.ok(new Set(row.runs).size >= 3 && row.runs.includes(row.reference), key);
    const stem = key.replaceAll("/", "_");
    const before = PNG.sync.read(readFileSync(new URL(stem + ".png", references)));
    const after = gunzipSync(readFileSync(new URL(stem + ".rgba.gz", kits)));
    assert.deepEqual([before.width, before.height], [row.width, row.height], key);
    assert.equal(after.length, before.data.length, key);
    let changed = 0;
    for (let i = 0; i < after.length; i += 4) {
      if (after.readUInt32BE(i) !== before.data.readUInt32BE(i)) changed++;
    }
    assert.equal(changed, row.base, key);
  }
});
