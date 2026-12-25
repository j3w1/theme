import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

interface PngLike {
  width: number;
  height: number;
  data: Buffer;
}
interface PngConstructor {
  new (opts: { width: number; height: number }): PngLike;
  sync: { write(png: PngLike): Buffer };
}
const { PNG } = createRequire(import.meta.url)("pngjs") as { PNG: PngConstructor };

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptUrl = pathToFileURL(path.join(pkgRoot, "tests/parity/tools/table-mask-attribution.mjs")).href;

const SHA_A = "f6ef924696ccb86cd702b0ec58562234d2f4978f7cf30beda63486c10647d602";
const SHA_B = "1746d52d27d9551eab0f98f1a06777d9b7736b86aaa5b2b0b8b52c97f14e7329";

function makeDiffPng(width: number, height: number, changedPoints: Array<[number, number]>): Buffer {
  const png = new PNG({ width, height });
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      png.data[i] = 12;
      png.data[i + 1] = 12;
      png.data[i + 2] = 12;
      png.data[i + 3] = 255;
    }
  }
  for (const [x, y] of changedPoints) {
    const i = (y * width + x) * 4;
    png.data[i] = 255;
    png.data[i + 1] = 0;
    png.data[i + 2] = 255;
    png.data[i + 3] = 255;
  }
  return PNG.sync.write(png);
}

describe("A112/A117 table region-mask attribution tool", () => {
  it("attributes j3table zebra-8 touch fractional-DPR scrollbar + exact row-seam bands and rejects first-cell interior pixels", async () => {
    const mod = await import(scriptUrl);
    const makeValues = (changed: number) => ({
      component: "j3table",
      state: "zebra-8",
      profile: { width: 412, touch: true, dpr: 1.25, scale: 2 },
      pixels: {
        changed,
        maxChannelDelta: 200,
        v138Size: "495x546",
        kitSize: "495x546",
        v138Sha256: SHA_A,
        kitSha256: SHA_B,
      },
      facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [], maxChannelDelta: 200 },
      v138: {
        rect: { x: 12, y: 268, width: 388, height: 429 },
        rects: {
          root: { x: 12, y: 268, width: 388, height: 429 },
          table: { x: 12, y: 268, width: 456, height: 417 },
          firstRow: { x: 12, y: 313, width: 456, height: 46.5 },
          firstCell: { x: 12, y: 313, width: 88.8, height: 46.5 },
        },
      },
    });

    const goodPts: Array<[number, number]> = [
      // On exact zebra row seams (bodyTop=61.25, rowHeight=58.125 -> seams at 177.5, 235.625, 526.25) inside firstCell x=[5..116]
      [5, 177], [60, 236], [116, 527],
      // Below table y>527 inside root bottom scrollbar strip y=[528..540]
      [25, 531], [200, 533], [403, 535],
    ];
    const goodRes = mod.attributeTableCapture({
      values: makeValues(goodPts.length),
      diffPng: makeDiffPng(495, 546, goodPts),
    });
    expect(goodRes.ok).toBe(true);
    expect(goodRes.unassignedCount).toBe(0);
    expect(goodRes.overlapCount).toBe(0);
    expect(goodRes.attributedSum).toBe(goodPts.length);
    expect(goodRes.counts).toEqual({
      "a116-1-touch-scrollbar": 3,
      "a48-sticky-zebra-edge": 3,
    });

    // Moving a seam pixel (5, 177) to (30, 90) inside firstCell interior away from any row seam MUST fail (a4.3).
    const interiorPts: Array<[number, number]> = [
      [30, 90], [60, 236], [116, 527],
      [25, 531], [200, 533], [403, 535],
    ];
    const interiorRes = mod.attributeTableCapture({
      values: makeValues(interiorPts.length),
      diffPng: makeDiffPng(495, 546, interiorPts),
    });
    expect(interiorRes.ok).toBe(false);
    expect(interiorRes.unassignedCount).toBe(1);
    expect(interiorRes.unassignedSamples).toEqual([{ x: 30, y: 90 }]);

    // Just outside fractional firstCell.x1 = (12 + 88.8 - 8) * 1.25 = 116.0 (or 116.25 for width 89): (117, 177) MUST fail (a5.4).
    const outsideCellValues = makeValues(goodPts.length);
    outsideCellValues.v138.rects.firstCell = { x: 12, y: 313, width: 89, height: 46.5 }; // x1 = 116.25
    const outsideCellPts: Array<[number, number]> = [
      [117, 177], [60, 236], [116, 527],
      [25, 531], [200, 533], [403, 535],
    ];
    const outsideCellRes = mod.attributeTableCapture({
      values: outsideCellValues,
      diffPng: makeDiffPng(495, 546, outsideCellPts),
    });
    expect(outsideCellRes.ok).toBe(false);
    expect(outsideCellRes.unassignedCount).toBe(1);
    expect(outsideCellRes.unassignedSamples).toEqual([{ x: 117, y: 177 }]);
  });

  it("attributes j3datatable w412-dpr1.25-s2 sticky Order header + exact switchTrack bounds and rejects unrelated toolbar or body pixels", async () => {
    const mod = await import(scriptUrl);
    const baseValues = (changed: number) => ({
      component: "j3datatable",
      state: "rest",
      profile: { width: 412, touch: false, dpr: 1.25, scale: 2 },
      pixels: {
        changed,
        maxChannelDelta: 255,
        v138Size: "458x306",
        kitSize: "458x306",
        v138Sha256: SHA_A,
        kitSha256: SHA_B,
      },
      facts: { valuesEqual: false, rectsEqual: true, rectDifferences: [], maxChannelDelta: 255 },
      v138: {
        rect: { x: 28, y: 352, width: 358, height: 237.4375 },
        rects: {
          root: { x: 28, y: 352, width: 358, height: 237.4375 },
          switchTrack: { x: 28, y: 358, width: 30, height: 16 },
          table: { x: 28, y: 392, width: 440, height: 197.4375 },
          orderHeader: { x: 28, y: 392, width: 206, height: 41.4375 },
          firstRow: { x: 28, y: 433.4375, width: 440, height: 48 },
          firstCell: { x: 28, y: 433.4375, width: 206, height: 48 },
        },
      },
    });

    const goodPts: Array<[number, number]> = [
      // Inside switchTrack (x=[5..43], y=[12.5..32.5])
      [7, 15], [42, 24],
      // Inside orderHeader (y in [55..107], x in [5..263])
      [21, 63], [106, 87],
    ];
    const goodRes = mod.attributeTableCapture({
      values: baseValues(goodPts.length),
      diffPng: makeDiffPng(458, 306, goodPts),
    });
    expect(goodRes.ok).toBe(true);
    expect(goodRes.unassignedCount).toBe(0);
    expect(goodRes.counts).toEqual({
      "a48-toolbar-switch": 2,
      "a116-3-sticky-order-header": 2,
    });

    // Moving a switch pixel (7, 15) to unrelated toolbar coordinate (350, 15) MUST fail (a4.3).
    const toolbarPts: Array<[number, number]> = [[350, 15], [42, 24], [21, 63], [106, 87]];
    const toolbarRes = mod.attributeTableCapture({
      values: baseValues(toolbarPts.length),
      diffPng: makeDiffPng(458, 306, toolbarPts),
    });
    expect(toolbarRes.ok).toBe(false);
    expect(toolbarRes.unassignedCount).toBe(1);
    expect(toolbarRes.unassignedSamples).toEqual([{ x: 350, y: 15 }]);

    // A stray changed pixel inside body rows (y=150) must also fail with unassignedCount === 1.
    const bodyPts: Array<[number, number]> = [...goodPts, [40, 150]];
    const bodyRes = mod.attributeTableCapture({
      values: baseValues(bodyPts.length),
      diffPng: makeDiffPng(458, 306, bodyPts),
    });
    expect(bodyRes.ok).toBe(false);
    expect(bodyRes.unassignedCount).toBe(1);

    // Just outside fractional switchTrack.x0 = (30 - 24) * 1.25 = 7.5 (allowed >= 6.5): (6, 15) MUST fail while (7, 15) passes (a5.4).
    const fractionalSwitchValues = baseValues(4);
    fractionalSwitchValues.v138.rects.switchTrack = { x: 30, y: 358, width: 30, height: 16 }; // x0 = 7.5
    const outsideSwitchPts: Array<[number, number]> = [[6, 15], [42, 24], [21, 63], [106, 87]];
    const outsideSwitchRes = mod.attributeTableCapture({
      values: fractionalSwitchValues,
      diffPng: makeDiffPng(458, 306, outsideSwitchPts),
    });
    expect(outsideSwitchRes.ok).toBe(false);
    expect(outsideSwitchRes.unassignedCount).toBe(1);
    expect(outsideSwitchRes.unassignedSamples).toEqual([{ x: 6, y: 15 }]);
  });
});
