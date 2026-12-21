import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import test from "node:test";
import { PNG } from "pngjs";
import { judge, summaryMarkdown } from "../scripts/tooling/parity-lib.mjs";

const key = "j3graph/default/w412-dpr1-s1.15";
const profile = { width: 412, touch: false, dpr: 1, scale: 1.15 };
const box = { left: 1, top: 0, right: 3, bottom: 1 };
const image = values => Buffer.from(values.flatMap(v => [v, 0, 0, 255]));
const png = values => PNG.sync.write({ width: 4, height: 1, data: image(values) });
const cap = { count: 1, delta: 5 };

function probe({ kit = [0, 5, 0, 0], v138 = [0, 0, 4, 0], entry = {}, capture = {}, mask = 0,
  load = name => name.endsWith(".rgba.gz") ? gzipSync(image([0, 0, 0, 0])) : Buffer.from([mask]) } = {}) {
  const c = { profile, state: "default", differences: [], rectDeltas: [],
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [] },
    pixels: { changed: kit.filter((n, i) => v138[i] !== n).length, v138Size: "4x1", kitSize: "4x1" },
    record: { v138: { svgBoxes: [box] }, kit: { svgBoxes: [box] } }, ...capture };
  const svgAA = { [key]: { kit: cap, v138: cap, width: 4, height: 1, base: 0, selectors: ["svg path"],
    reference: "run1", runs: ["run1", "run2", "run3"], rectDeltas: [], ...entry } };
  const verdict = judge([c], [], ["default"], { spec: { id: "j3graph", states: { default: {} } },
    images: new Map([[c, { kit: png(kit), v138: png(v138) }]]), runnerClass: "azure", svgAA, readFixture: load });
  return { c, verdict };
}

test("D-082 reports the two independent changes, their deltas and runner", () => {
  const { c, verdict } = probe();
  assert.equal(verdict.pass, true);
  assert.equal(c.status, "svg-aa-bounded");
  assert.deepEqual(c.svgAA, { kit: { count: 1, delta: 5 }, v138: { count: 1, delta: 4 }, runnerClass: "azure" });
  const md = summaryMarkdown({ component: { id: "j3graph", route: "/components/j3graph/", v138: { hash: "graph" },
    kit: { component: "J3Graph", fixture: "graph" } }, options: { widths: [412], scales: [1.15], dprs: [1] },
    states: ["default"], captures: [c], verdict });
  assert.match(md, /svg-aa-bounded.*kit 1.*5.*v1\.38 1.*4.*azure/);
});

test("D-082 checks evidence even on zero differences and refuses missing or invalid inputs", () => {
  for (const load of [() => undefined, () => { throw new Error("absent"); }]) {
    const { c, verdict } = probe({ kit: [0, 0, 0, 0], v138: [0, 0, 0, 0], load });
    assert.equal(verdict.pass, false);
    assert.match(c.error, /D-082 reference missing/);
  }
  for (const options of [
    { kit: [1, 0, 0, 0] }, { v138: [0, 0, 0, 1] }, { kit: [0, 6, 0, 0] }, { v138: [0, 0, 6, 0] },
    { kit: [0, 1, 1, 0] }, { v138: [0, 1, 1, 0] }, { kit: [0, 6, 0, 0], v138: [0, 6, 0, 0] },
    { entry: { runs: ["run1", "run1", "run1"] } }, { entry: { base: 1 } }, { mask: 128 },
    { entry: { kit: { count: 1 } } }, { capture: { record: {} } }, { capture: { rectDeltas: [{ delta: 1 }] } },
    { capture: { facts: { rectsEqual: false } } }, { load: () => Buffer.alloc(1) },
  ]) assert.equal(probe(options).verdict.pass, false, JSON.stringify(options));
});

test("D-082 retains base differences and checks new v1.38 changes against the kit reference", () => {
  const { c, verdict } = probe({ mask: 1, entry: { base: 1 }, v138: [100, 0, 4, 0] });
  assert.equal(verdict.pass, true);
  assert.equal(c.svgAA.v138.count, 1);
  assert.equal(probe({ mask: 1, entry: { base: 1 } }).verdict.pass, false);
});

test("hosted parity counts only successful SVG checks as passed", async () => {
  const { summarizeCaptures } = await import("../scripts/ci/hosted-parity.mjs");
  const summary = summarizeCaptures({ captures: [
    { status: "svg-aa-bounded", pass: true }, { status: "svg-aa-bounded", pass: false },
  ] });
  assert.equal(summary.passed, 1);
  assert.equal(summary.failed, 1);
});

test("A156 checks the full ruled array, including its part list", () => {
  const rectDeltas = [
    { part: "edge", property: "x", v138: 189.9140625, kit: 192.25, delta: 2.3359375 },
    { part: "endpointBody", property: "x", v138: 106.4140625, kit: 108.75, delta: 2.3359375 },
  ];
  const facts = { valuesEqual: true, rectsEqual: false, rectDifferences: ["edge", "endpointBody"] };
  const entry = { rectDeltas };
  assert.equal(probe({ entry, capture: { rectDeltas, facts } }).verdict.pass, true);
  for (const changed of [[], rectDeltas.slice(0, 1), [...rectDeltas, rectDeltas[0]],
    [rectDeltas[0], { ...rectDeltas[1], delta: 2.3359376 }]]) {
    assert.equal(probe({ entry, capture: { rectDeltas: changed, facts } }).verdict.pass, false);
  }
  assert.equal(probe({ entry, capture: { rectDeltas, facts: { ...facts, rectDifferences: ["edge"] } } }).verdict.pass, false);
});

test("D-082 rejects contradictory image sizes and inconsistent facts", () => {
  for (const capture of [
    { pixels: { changed: 2, v138Size: "4x1", kitSize: "5x1" } },
    { facts: { valuesEqual: true, rectsEqual: true, rectDifferences: ["different"] } },
    { differences: [{ part: "root", property: "width", v138: 3, kit: 4 }] },
  ]) assert.equal(probe({ capture }).verdict.pass, false);
});

test("A136 projects the named child's stroke into device pixels after placement", async () => {
  const { svgBoxes } = await import("../scripts/tooling/parity-svg-aa.mjs");
  const path = { getBoundingClientRect: () => ({ left: 12.25, right: 16.5, top: 22, bottom: 23.5 }) };
  const root = { getBoundingClientRect: () => ({ left: 10, top: 20 }),
    querySelectorAll: selector => selector === "path.edge" ? [path] : [] };
  const env = { document: { querySelector: () => root }, isSvg: el => el === path,
    getComputedStyle: () => ({ stroke: "currentColor", strokeWidth: "1.5px" }) };
  const args = { root: ".graph", selectors: ["path.edge"], margin: 4, dpr: 2 };
  assert.deepEqual(svgBoxes(args, env), [{ left: 11, top: 10, right: 23, bottom: 17 }]);
  assert.throws(() => svgBoxes({ ...args, selectors: ["missing"] }, env), /missing/);
});
