import assert from "node:assert/strict";
import test from "node:test";
import { PNG } from "pngjs";
import { assertVisual, captureVisual } from "../scripts/ci/visual.mjs";

function specimen() {
  const image = new PNG({ width: 2, height: 2 });
  image.data.fill(255);
  return {
    fingerprint: { os: "linux", version: "locked", font: "fixture", data: "sample" },
    boxes: [{ selector: "#sample", x: 0, y: 0, width: 2, height: 2 }],
    png: PNG.sync.write(image),
  };
}

test("visual comparison accepts independent equal captures and detects a single channel step", () => {
  const candidate = specimen();
  assertVisual(specimen(), candidate);
  const image = PNG.sync.read(candidate.png);
  image.data[14]--;
  candidate.png = PNG.sync.write(image);
  assert.throws(() => assertVisual(specimen(), candidate), /pixel mismatch \(1 changed\)/);
});

test("geometry is independent of pixels and missing or empty checks fail", async () => {
  const candidate = specimen();
  candidate.boxes[0].x += 0.25;
  assert.throws(() => assertVisual(specimen(), candidate), /geometry mismatch/);
  candidate.boxes = [];
  assert.throws(() => assertVisual(specimen(), candidate), /No visual checks matched/);
  assert.throws(() => assertVisual(candidate, candidate), /No visual checks matched/);
  await assert.rejects(captureVisual(null, { selectors: [] }), /No visual checks requested/);
});

test("refuse cross-environment and cross-data comparisons before decoding pixels", () => {
  for (const key of ["os", "version", "font", "data"]) {
    const candidate = specimen();
    candidate.fingerprint[key] = "different";
    candidate.png = null;
    assert.throws(() => assertVisual(specimen(), candidate), /fingerprint mismatch/);
  }
});
