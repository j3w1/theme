// An anchored card whose right or bottom edge is fractional, and one the viewport limits (#577, Analyst A237).
import assert from "node:assert/strict";
import test from "node:test";
import { PNG } from "pngjs";
import * as parityLib from "../scripts/tooling/parity-lib.mjs";
const { cardCropNote, chooseCropMargin, cropCardEdges, decodePng, evaluateCardPaint, MARGIN, positionInsideLimit, sameCardBox, summaryMarkdown } = parityLib;

const PAGE = [20, 8, 8];
const BORDER = [74, 32, 32];
const FILL = [0, 0, 0];
const side = { width: "1px", style: "solid", color: "rgb(74, 32, 32)", fill: "rgb(0, 0, 0)" };
const borders = { right: side, bottom: side };
const mix = (a, b, part) => a.map((value, i) => Math.floor(value * part + b[i] * (1 - part)));

/** A screenshot from the card's corner: fill, then a border line, then the page, per axis; `at` may repaint a pixel. */
function screen({ right, bottom, lines = 1, size = 64, at = () => null }) {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const color = at(x, y) ?? (x >= right || y >= bottom ? PAGE : x >= right - lines || y >= bottom - lines ? BORDER : FILL);
      png.data.set([...color, 255], (y * size + x) * 4);
    }
  }
  return PNG.sync.write(png);
}
const rect = (width, height) => ({ x: 383, y: 264, width, height });
const cutSize = bytes => { const png = decodePng(bytes); return [png.width, png.height]; };

test("A237: the crop ends at the device pixel the card's edges are drawn on, rounded up or down", () => {
  for (const [height, dpr, bottom, lines] of [[30.8125, 1, 31, 1], [30.40625, 1, 30, 1], [30.8125, 2, 62, 2], [30.40625, 2, 60, 2]]) {
    const cut = cropCardEdges(screen({ right: 40 * dpr, bottom, lines, size: 90 }), { rect: rect(40, height), dpr, borders });
    assert.deepEqual(cutSize(cut), [40 * dpr, bottom], `${height} at ${dpr}`);
  }
  assert.deepEqual(cutSize(cropCardEdges(screen({ right: 41, bottom: 30 }), { rect: rect(40.75, 30), dpr: 1, borders })), [41, 30]);
});

test("A237: a border missed by one pixel fails, on either edge and either way", () => {
  const at = { rect: rect(40, 30.8125), dpr: 1, borders };
  for (const off of [-1, 1]) {
    assert.throws(() => cropCardEdges(screen({ right: 40, bottom: 31 + off }), at), /bottom border/, `bottom ${off}`);
    assert.throws(() => cropCardEdges(screen({ right: 40 + off, bottom: 31 }), at), /right border/, `right ${off}`);
  }
  // One foreign pixel in the last row is enough.
  assert.throws(() => cropCardEdges(screen({ right: 40, bottom: 31, at: (x, y) => x === 20 && y === 30 ? FILL : null }), at), /bottom border/);
  for (const bad of [{ ...side, width: "0px" }, { ...side, style: "none" }, { ...side, color: "rgba(74, 32, 32, 0.5)" }, undefined]) {
    assert.throws(() => cropCardEdges(screen({ right: 40, bottom: 31 }), { ...at, borders: { right: side, bottom: bad } }), /bottom border/);
  }
});

test("A237: a row or column part card, part page is left out, and the last one kept is the border's exact mix", () => {
  // 55 x 1.25 = 68.75: row 68 is three quarters card, and row 67 is half border, half fill. 40 x 1.25 = 50 is whole.
  const drawn = last => screen({ right: 50, bottom: 0, size: 80, at: (x, y) => x >= 50 || y > last + 1 ? PAGE :
    y === last + 1 ? mix(BORDER, PAGE, 0.75) : x === 49 ? BORDER : y === last ? mix(BORDER, FILL, 0.5) : x === 48 ? mix(BORDER, FILL, 0.25) : FILL });
  const at = { rect: rect(40, 54.8125), dpr: 1.25, borders };
  assert.deepEqual(cutSize(cropCardEdges(drawn(67), at)), [50, 68]);
  for (const last of [66, 68]) assert.throws(() => cropCardEdges(drawn(last), at), /bottom border/, String(last));
});

test("A237: a capture names each mixed row and column its crop leaves out, and only then", () => {
  const row = "1 mixed row below the crop left out";
  const column = "1 mixed column right of the crop left out";
  assert.equal(cardCropNote(rect(40, 54.8125), 1.25), row);
  assert.equal(cardCropNote(rect(54.8125, 40), 1.25), column);
  assert.equal(cardCropNote(rect(54.8125, 54.8125), 1.25), `${row}; ${column}`);
  for (const [box, dpr] of [[rect(40, 54.8125), 1], [rect(40, 54.8125), 2], [rect(40, 55), 1.25]]) assert.equal(cardCropNote(box, dpr), null);
  const capture = (scale, extra = {}) => ({
    state: "open", inventory: "Open", profile: { width: 412, touch: false, dpr: 1.25, scale }, differences: [], allowed: [], unexpected: [],
    pixels: { changed: 0 }, pass: true, status: "pass", ...extra,
  });
  const text = summaryMarkdown({
    component: { id: "j3x", v138: { hash: "j3x" }, kit: { component: "J3X" }, states: { open: {} }, allow: [] },
    options: { widths: [412], dprs: [1.25], scales: [1, 1.3], touch: false }, states: ["open"],
    captures: [capture(1), capture(1.3, { cropNote: row, clamped: { x: { wish: 24, limit: 22, position: 20 } } })],
    verdict: { pass: true, problems: [], stale: [] }, fonts: { version: "0" }, browser: "Chromium 0",
  }).split("\n");
  assert.deepEqual(text.filter(line => line.includes(row)), [`- open w412-dpr1.25-s1.3: ${row}`]);
  assert.deepEqual(text.filter(line => line.includes("limit 22")), ["- open w412-dpr1.25-s1.3: x 24 wanted, limit 22, both sides at 20"]);
});

const box = rect(262, 54.8125);
const snapshot = (change = {}) => ({
  popoverOpen: true, backdropClear: true, nestedBackdropsClear: true, boxShadow: "none", outlineStyle: "none",
  filter: "none", textShadow: "none", beforeContent: "none", afterContent: "none", overflowX: "hidden",
  overflowY: "hidden", overflowClipMargin: "0px", clientWidth: 260, clientHeight: 53, scrollWidth: 260, scrollHeight: 53,
  rect: { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height }, descendants: [], ...change,
});

test("A237: a fractional right or bottom edge passes A141's containment; every other A141 condition stays", () => {
  const check = (change, options) => evaluateCardPaint(snapshot(change), { expectedRect: box, placementWhole: true, ...options }).eligible;
  assert.equal(check(), true);
  assert.equal(check({}, { placementWhole: false }), false);
  assert.equal(check({}, { expectedRect: { ...box, height: 54.796875 } }), false, "drifted");
  const top = { ...box, y: 264.5 };
  assert.equal(check({ rect: { left: 383, top: 264.5, right: 645, bottom: 319.3125 } }, { expectedRect: top }), false, "fractional top");
  for (const change of [
    { popoverOpen: false }, { backdropClear: false }, { boxShadow: "0 0 4px red" }, { outlineStyle: "solid" }, { filter: "blur(1px)" },
    { textShadow: "0 0 1px red" }, { beforeContent: '"x"' }, { afterContent: '"x"' }, { overflowClipMargin: "2px" }, { descendants: undefined },
  ]) assert.equal(check(change), false, JSON.stringify(change));
  const painted = bottom => [{
    label: "p", paints: true, clippedByPanel: true, scrollOverflowsOutsidePanel: false, boxShadow: "none", outlineStyle: "none", filter: "none",
    textShadow: "none", beforeContent: "none", afterContent: "none", paintedRect: { left: 384, top: 265, right: 600, bottom },
  }];
  assert.equal(check({ descendants: painted(318.8125) }), true);
  assert.equal(check({ descendants: painted(318.9) }), false, "paints below the fractional edge");
  assert.equal(evaluateCardPaint(undefined, { expectedRect: box, placementWhole: true }).eligible, false);
});

test("A237: a fractional box is cropped without a margin only if both sides have it to the last decimal", () => {
  assert.equal(sameCardBox(box, { ...box }), true);
  for (const change of [{ height: 54.796875 }, { width: 262.015625 }, { x: 384 }, { y: 265 }]) assert.equal(sameCardBox(box, { ...box, ...change }), false);
  // Whole boxes keep A141 as it was: a different whole size is a pixel difference of its own.
  assert.equal(sameCardBox(rect(40, 30), rect(41, 30)), true);
  const ok = { eligible: true };
  assert.equal(chooseCropMargin({ openedViaTrigger: true, v138ZeroMargin: ok, kitZeroMargin: ok, sameBox: false }), MARGIN);
  assert.equal(chooseCropMargin({ openedViaTrigger: true, v138ZeroMargin: ok, kitZeroMargin: ok, sameBox: true }), 0);
});

test("A237: a card the viewport limits goes to the next whole position inside the limit, if v1.38 stood inside it too", () => {
  const at = (wish, got, natural, step = 4) => positionInsideLimit({ wish: { x: wish, y: 436 }, got: { x: got, y: 436 }, natural: { x: natural, y: 435 }, step });
  assert.deepEqual(at(24, 22, 22), { x: { wish: 24, limit: 22, position: 20 } });
  assert.deepEqual(at(4, 8, 8, 5), { x: { wish: 4, limit: 8, position: 10 } });
  assert.equal(at(24, 24, 22), null, "nothing was limited");
  // The kit's own limit is tighter than v1.38's: a real difference, which must fail.
  assert.equal(at(24, 18, 22), null);
  assert.equal(at(4, 12, 8), null);
});
