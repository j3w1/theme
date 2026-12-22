// A live phone sheet whose top edge is fractional (#577, Analyst A210, extending A168).
import assert from "node:assert/strict";
import test from "node:test";
import { PNG } from "pngjs";
import * as parityLib from "../scripts/tooling/parity-lib.mjs";
const { cropBox, cropSheetRows, decodePng, evaluateSheetPaint } = parityLib;

const PAGE = [20, 8, 8];
const BORDER = [74, 32, 32];
const FILL = [0, 0, 0];
const border = { width: "1px", style: "solid", color: "rgb(74, 32, 32)", fill: "rgb(0, 0, 0)" };

/** A 40 px wide screenshot whose rows are the dimmed page down to `edge`, then `lines` border rows, then the sheet. */
function screen({ edge, height, lines = 1, row = () => null }) {
  const png = new PNG({ width: 40, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < 40; x++) {
      png.data.set([...(row(x, y) ?? (y < edge ? PAGE : y < edge + lines ? BORDER : FILL)), 255], (y * 40 + x) * 4);
    }
  }
  return PNG.sync.write(png);
}
const rgb = (bytes, x, y) => {
  const png = decodePng(bytes);
  return [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)];
};

test("A210: the crop starts at the device pixel the sheet's top edge is drawn on, rounded down or up", () => {
  for (const [top, dpr, edge, height, lines] of [
    [820.1875, 1, 820, 915, 1],
    [807.59375, 1, 808, 915, 1],
    [820.1875, 1.25, 1025, 1144, 1],
    [807.59375, 1.25, 1010, 1144, 1],
    [820.1875, 1.5, 1230, 1373, 1],
    [807.59375, 1.5, 1212, 1373, 1],
    [820.1875, 2, 1640, 1830, 2],
    [807.59375, 2, 1616, 1830, 2],
  ]) {
    const cut = cropSheetRows(screen({ edge, height, lines }), { top, dpr, border });
    const png = decodePng(cut);
    assert.deepEqual([png.width, png.height], [40, height - edge], `${top} at ${dpr}`);
    assert.deepEqual(rgb(cut, 20, 0), BORDER);
    assert.deepEqual(rgb(cut, 20, lines), FILL);
    assert.deepEqual(rgb(cut, 20, png.height - 1), FILL);
  }
});

test("A210: an edge between two device rows is cropped from the first row inside the sheet, which must be the exact mix", () => {
  // 802 x 1.25 = 1002.5: row 1002 is half page, and row 1003 is three quarters border and one quarter fill.
  const mix = (a, b, part) => a.map((value, i) => Math.floor(value * part + b[i] * (1 - part)));
  const drawn = edge => screen({ edge: 0, lines: 0, height: 1144, row: (x, y) => y < edge ? PAGE : y === edge ? mix(BORDER, PAGE, 0.5) :
    y === edge + 1 ? mix(BORDER, FILL, 0.75) : FILL });
  const at = { top: 802.1875, dpr: 1.25, border };
  const cut = cropSheetRows(drawn(1002), at);
  assert.equal(decodePng(cut).height, 1144 - 1003);
  assert.deepEqual(rgb(cut, 20, 0), mix(BORDER, FILL, 0.75));
  for (const edge of [1001, 1003]) assert.throws(() => cropSheetRows(drawn(edge), at), /top border/, String(edge));
  assert.throws(() => cropSheetRows(drawn(1002), { ...at, border: { ...border, fill: "rgba(0, 0, 0, 0)" } }), /fill/);
});

test("A210: a border missed by one pixel fails, above or below, also where the border is two pixels thick", () => {
  for (const [top, dpr, edge, height, lines] of [[820.1875, 1, 820, 915, 1], [807.59375, 1, 808, 915, 1], [820.1875, 2, 1640, 1830, 2]]) {
    for (const off of [-1, 1]) {
      assert.throws(() => cropSheetRows(screen({ edge: edge + off, height, lines }), { top, dpr, border }), /top border/, `${top} at ${dpr}, ${off}`);
    }
  }
  const at = { top: 820.1875, dpr: 1, border };
  // One foreign pixel in the row is enough; only the corners, where the side borders and a fractional x are drawn, are free.
  const spot = column => screen({ edge: 820, height: 915, row: (x, y) => y === 820 && x === column ? FILL : null });
  assert.throws(() => cropSheetRows(spot(20), at), /top border/);
  assert.doesNotThrow(() => cropSheetRows(spot(0), at));
  // Without a solid opaque top border there is nothing to check the row against.
  const clean = screen({ edge: 820, height: 915 });
  for (const bad of [{ ...border, width: "0px" }, { ...border, style: "none" }, { ...border, color: "rgba(74, 32, 32, 0.5)" }, undefined]) {
    assert.throws(() => cropSheetRows(clean, { ...at, border: bad }), /top border/);
  }
});

test("A210: the row check takes a mix only at its two whole neighbours, and reads every pixel inside the corners", () => {
  const mix = (a, b, part, add = 0) => a.map((value, i) => Math.floor(value * part + b[i] * (1 - part)) + add);
  const drawn = add => screen({ edge: 0, lines: 0, height: 1144, row: (x, y) => y < 1002 ? PAGE : y === 1002 ? mix(BORDER, PAGE, 0.5) :
    y === 1003 ? mix(BORDER, FILL, 0.75, add) : FILL });
  const at = { top: 802.1875, dpr: 1.25, border };
  assert.doesNotThrow(() => cropSheetRows(drawn(0), at));
  assert.throws(() => cropSheetRows(drawn(2), at), /top border/);
  // At DPR 1 only the outer two pixels on each side are free.
  const spot = column => screen({ edge: 820, height: 915, row: (x, y) => y === 820 && x === column ? FILL : null });
  for (const column of [1, 38]) assert.doesNotThrow(() => cropSheetRows(spot(column), { top: 820.1875, dpr: 1, border }));
  for (const column of [2, 37]) assert.throws(() => cropSheetRows(spot(column), { top: 820.1875, dpr: 1, border }), /top border/);
});

test("A215: a capture names the mixed row its crop leaves out, and only then", () => {
  const { sheetCropNote, summaryMarkdown } = parityLib;
  const note = "1 mixed row above the crop left out";
  assert.equal(sheetCropNote(802.1875, 1.25), note);
  assert.equal(sheetCropNote(807.59375, 1.5), null);
  for (const [top, dpr] of [[820.1875, 1], [807.59375, 2], [820.1875, 1.25], [821, 1.25]]) assert.equal(sheetCropNote(top, dpr), null, `${top} at ${dpr}`);
  const backdrop = { v138: { "background-color": "rgba(0, 0, 0, 0.6)" }, kit: { "background-color": "rgba(0, 0, 0, 0.6)" }, equal: true };
  const capture = (scale, cropNote) => ({
    state: "tap", inventory: "Tap", profile: { width: 412, touch: true, dpr: 1.25, scale }, differences: [], allowed: [], unexpected: [],
    pixels: { changed: 0 }, backdrop, ...(cropNote ? { cropNote } : {}), pass: true, status: "pass",
  });
  const text = summaryMarkdown({
    component: { id: "j3x", v138: { hash: "j3x" }, kit: { component: "J3X" }, states: { tap: {} }, allow: [] },
    options: { widths: [412], dprs: [1.25], scales: [1, 1.3], touch: true }, states: ["tap"],
    captures: [capture(1), capture(1.3, note)], verdict: { pass: true, problems: [], stale: [] }, fonts: { version: "0" }, browser: "Chromium 0",
  });
  assert.deepEqual(text.split("\n").filter(line => line.includes(note)), [`- tap w412-touch-dpr1.25-s1.3: ${note}`]);
});

const rect = { x: 8.40625, y: 820.1875, width: 395.1875, height: 94.8125 };
const snapshot = (change = {}) => ({
  popoverOpen: true, backdropClear: false, nestedBackdropsClear: true, boxShadow: "none", outlineStyle: "none",
  filter: "none", textShadow: "none", beforeContent: "none", afterContent: "none", overflowX: "hidden",
  overflowY: "hidden", overflowClipMargin: "0px", clientWidth: 395, clientHeight: 94, scrollWidth: 395, scrollHeight: 94,
  rect: { left: rect.x, top: rect.y, right: rect.x + rect.width, bottom: 915 }, descendants: [], ...change,
});

test("A210: a fractional top passes A168's containment; every other A168 condition stays", () => {
  const check = (change, expectedRect = rect) => evaluateSheetPaint(snapshot(change), { expectedRect }).eligible;
  const ink = top => ({
    label: "title", paints: true, clippedByPanel: true, scrollOverflowsOutsidePanel: false, boxShadow: "none",
    outlineStyle: "none", filter: "none", textShadow: "none", beforeContent: "none", afterContent: "none",
    paintedRect: { left: 21, top, right: 380, bottom: 860 },
  });
  assert.equal(check(), true);
  assert.equal(check({ descendants: [ink(821)] }), true);
  // Between the rounded-out and the real top edge.
  assert.equal(check({ descendants: [ink(820.05)] }), false);
  assert.equal(check({ boxShadow: "rgb(0, 0, 0) 0px 2px 4px 0px" }), false);
  assert.equal(check({ outlineStyle: "solid" }), false);
  assert.equal(check({ nestedBackdropsClear: false }), false);
  // A drifted top, and a bottom that is not on a whole pixel.
  assert.equal(check({}, { ...rect, y: 820.171875 }), false);
  const bottom = 914.5;
  assert.equal(check({ rect: { ...snapshot().rect, bottom } }, { ...rect, height: bottom - rect.y }), false);
});

test("A210: both sheets need the same top to the last decimal and a bottom on the screen's edge", () => {
  const viewport = { width: 412, height: 915 };
  assert.deepEqual(cropBox({ ...rect }, viewport, 0, rect), { clip: rect });
  const moved = { ...rect, y: rect.y + 1 / 64, height: rect.height - 1 / 64 };
  assert.throws(() => cropBox(moved, viewport, 0, rect), /sheet/);
  const floating = { ...rect, y: rect.y - 1 };
  assert.throws(() => cropBox(floating, viewport, 0, floating), /sheet/);
});

test("A210: a sheet at a whole-number top is captured exactly as before, a fractional one from its cut rows", async () => {
  const { shotSheet } = await import("../scripts/tooling/parity.mjs");
  const clips = [];
  const page = {
    screenshot: async options => { clips.push(options.clip); return screen({ edge: 820, height: 915 }); },
    $eval: async () => border,
  };
  const viewport = { width: 412, height: 915 };
  const whole = { x: 0, y: 726, width: 412, height: 189 };
  const untouched = await shotSheet(page, "#sheet", whole, viewport, 1.25);
  assert.deepEqual(clips, [whole]);
  assert.ok(untouched.equals(screen({ edge: 820, height: 915 })));
  clips.length = 0;
  const cut = await shotSheet(page, "#sheet", rect, viewport, 1);
  // From the screen's top, because Playwright rounds a fractional clip's height down and would lose its last row.
  assert.deepEqual(clips, [{ ...rect, y: 0, height: 915 }]);
  assert.equal(decodePng(cut).height, 95);
});
