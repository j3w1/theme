import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import test from "node:test";
import { PNG } from "pngjs";
import { judge, summaryMarkdown } from "../scripts/tooling/parity-lib.mjs";

const key = "j3graph/default/w412-dpr1-s1.15";
const profile = { width: 412, touch: false, dpr: 1, scale: 1.15 };
const box = { left: 1, top: 0, right: 3, bottom: 1 };
const image = values => Buffer.from(values.flatMap(v => [v, 0, 0, 255]));
const png = values => PNG.sync.write({ width: 4, height: 1, data: image(values) });
const cap = { count: 1, delta: 5 };

function probe({ allow = [], testKey = key, kit = [0, 5, 0, 0], v138 = [0, 0, 4, 0], entry = {}, capture = {}, basePixels = [0, 0, 0, 0],
  load = name => name.endsWith(".rgba.gz") ? gzipSync(image([0, 0, 0, 0])) : png(basePixels) } = {}) {
  const c = { profile, state: "default", differences: [], rectDeltas: [],
    facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [] },
    pixels: { changed: kit.filter((n, i) => v138[i] !== n).length, v138Size: "4x1", kitSize: "4x1" },
    record: { v138: { svgBoxes: [box] }, kit: { svgBoxes: [box] } }, ...capture };
  const svgAA = { [testKey]: { kit: cap, v138: cap, width: 4, height: 1, base: 0, selectors: ["svg path"],
    reference: "run1", runs: ["run1", "run2", "run3"], rectDeltas: [], ...entry } };
  const verdict = judge([c], allow, [c.state], { spec: { id: "j3graph", states: { [c.state]: {} } },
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
    { entry: { runs: ["run1", "run1", "run1"] } }, { entry: { base: 1 } }, { basePixels: [128, 0, 0, 0] },
    { entry: { kit: { count: 1 } } }, { capture: { record: {} } }, { capture: { rectDeltas: [{ delta: 1 }] } },
    { capture: { facts: { rectsEqual: false } } }, { load: () => Buffer.alloc(1) },
  ]) assert.equal(probe(options).verdict.pass, false, JSON.stringify(options));
});

test("D-082 retains base differences and checks new v1.38 changes against its own reference", () => {
  const { c, verdict } = probe({ basePixels: [100, 0, 0, 0], entry: { base: 1 }, v138: [100, 0, 4, 0] });
  assert.equal(verdict.pass, true);
  assert.equal(c.svgAA.v138.count, 1);
  assert.equal(probe({ basePixels: [100, 0, 0, 0], entry: { base: 1 } }).verdict.pass, false);
});

test("hosted parity counts only successful SVG checks as passed", async () => {
  const { summarizeCaptures } = await import("../scripts/ci/hosted-parity.mjs");
  const summary = summarizeCaptures({ captures: [
    { status: "svg-aa-bounded", pass: true }, { status: "svg-aa-bounded", pass: false },
  ] });
  assert.equal(summary.passed, 1);
  assert.equal(summary.failed, 1);
});

// Hosted 50770055080, graph edge-hot at 412 px. A120 applies alongside the A124 dimensions.
const endpointFill = {
  part: "endpointBody", property: "background-color", v138: "rgb(20, 10, 10)", kit: "rgb(20, 8, 8)",
};
const a120 = { ...endpointFill, state: "edge-hot", ruling: "Analyst A120: map endpoint fill to color.v5.selected" };

function checkMeasuredGeometry(args) {
  const { capture } = args;
  const rects = capture.rectDeltas;
  assert.equal(probe(args).verdict.pass, true);
  for (const changed of [undefined, [], rects.slice(1), [...rects, rects[0]],
    [{ ...rects[0], delta: rects[0].delta + 0.001 }, ...rects.slice(1)]]) {
    assert.equal(probe({ ...args, capture: { ...capture, rectDeltas: changed } }).verdict.pass, false);
  }
  const facts = { ...capture.facts, rectDifferences: ["edge"] };
  assert.equal(probe({ ...args, capture: { ...capture, facts } }).verdict.pass, false);
  if (capture.state === "edge-hot") {
    const withoutFill = args.allow.filter(d => d.property !== "background-color");
    assert.equal(probe({ ...args, allow: withoutFill }).verdict.pass, false);
  }
}

test("A156 checks the full ruled array, including its part list", () => {
  const rectDeltas = [
    { part: "edge", property: "x", v138: 189.9140625, kit: 192.25, delta: 2.3359375 },
    { part: "endpointBody", property: "x", v138: 106.4140625, kit: 108.75, delta: 2.3359375 },
  ];
  const facts = { valuesEqual: true, rectsEqual: false, rectDifferences: ["edge", "endpointBody"] };
  const entry = { rectDeltas };
  assert.equal(probe({ entry, capture: { rectDeltas, facts } }).verdict.pass, false);
  for (const touch of [false, true]) {
    const measured = rectDeltas.map(r => ({ ...r, v138: r.v138 - (touch ? 2 : 0), kit: r.kit - (touch ? 2 : 0) }));
    const testKey = "j3graph/edge-hot/w412" + (touch ? "-touch" : "") + "-dpr1-s1";
    const capture = { facts: { ...facts, valuesEqual: false }, differences: [endpointFill],
      state: "edge-hot", profile: { ...profile, touch, scale: 1 }, rectDeltas: measured };
    const allow = [a120];
    checkMeasuredGeometry({ testKey, allow, entry: { rectDeltas: measured }, capture });
    assert.equal(probe({ testKey, allow, entry: { rectDeltas: measured }, capture }).verdict.pass, true);
    const forged = measured.map(r => ({ ...r, delta: 3, kit: r.v138 + 3 }));
    assert.equal(probe({ testKey, allow, entry: { rectDeltas: forged }, capture: { ...capture, rectDeltas: forged } }).verdict.pass, false);
  }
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

const s2Rects = [
    { part: "edge", property: "x", v138: 96.24791717529297, kit: 295.70416259765625, delta: 199.45624542236328 },
    { part: "edge", property: "width", v138: 52.541664123535156, kit: 52.54168701171875, delta: 0.00002288818359375 },
    { part: "edge", property: "height", v138: 168.13336181640625, kit: 148.73333740234375, delta: -19.4000244140625 },
    { part: "endpointBody", property: "x", v138: 133.83541870117188, kit: 119.89167022705078, delta: -13.943748474121094 },
  ];
const dimensions = s2Rects.slice(1, 3).map(({ delta, ...value }) => value);
const dimensionAllow = state => dimensions.map(d => ({
  ...d, ruling: "Analyst A124 dimension", state, width: 412, touch: false, scale: 2,
}));
const s2Facts = { valuesEqual: false, rectsEqual: false, rectDifferences: ["edge", "endpointBody"] };
const badgeBox = { left: 0, top: 0, right: 4, bottom: 1, badge: true };

test("A156 admits exact A124 dimensions only when both evidence sources agree", () => {
  const rectDeltas = s2Rects;
  const differences = rectDeltas.slice(1, 3).map(({ delta, ...value }) => value);
  const allow = differences.map(d => ({ ...d, ruling: "Analyst A124 dimension" }));
  const facts = { valuesEqual: false, rectsEqual: false, rectDifferences: ["edge", "endpointBody"] };
  const capture = { differences, facts, rectDeltas };
  const entry = { rectDeltas };
  assert.equal(probe({ allow, entry, capture }).verdict.pass, false);
  for (const state of ["default", "edge-hot"]) {
    const badge = state === "default";
    const record = { kit: { svgBoxes: [badge ? badgeBox : box] }, v138: { svgBoxes: [badge ? badgeBox : box] } };
    const args = { testKey: "j3graph/" + state + "/w412-dpr1-s2", allow: badge ? dimensionAllow(state) : [...dimensionAllow(state), a120],
      entry: badge ? { ...entry, selectors: [], badge: "Review" } : entry,
      kit: [0, 0, 0, 0], v138: [0, 0, 0, 0],
      capture: { ...capture, state, record, profile: { ...profile, scale: 2 },
        differences: badge ? dimensions : [...dimensions, endpointFill] } };
    checkMeasuredGeometry(args);
    const wrongWidth = { ...dimensions[0], kit: 60 };
    const alteredAllow = [{ ...args.allow[0], kit: 60 }, ...args.allow.slice(1)];
    const measured = { ...args.capture, differences: [wrongWidth, ...args.capture.differences.slice(1)] };
    assert.equal(probe({ ...args, allow: alteredAllow, capture: measured }).verdict.pass, false);
    assert.equal(probe(args).verdict.pass, true);
    assert.equal(probe({ ...args, allow: args.allow.slice(1) }).verdict.pass, false);
  }
  assert.equal(probe({ allow: allow.slice(1), entry, capture }).verdict.pass, false);
  const altered = [{ ...differences[0], kit: 60 }, differences[1]];
  assert.equal(probe({ allow: altered.map(d => ({ ...d, ruling: "Analyst A124 dimension" })),
    entry, capture: { ...capture, differences: altered } }).verdict.pass, false);
});

test("D-082 replaces just the listed pin for the measured profile", () => {
  const pin = { id: "a124-profile", ruling: "Analyst A124", state: "default",
    pixels: { "w412-dpr1-s1.15": { kitSize: "4x1", v138Size: "4x1", kitSha256: "a".repeat(64), changed: 0 } } };
  const entry = { replaces: pin.id };
  assert.equal(probe({ entry, allow: [pin] }).verdict.pass, true);
  assert.equal(probe({ entry, allow: [pin, { ...pin, id: "unrelated" }] }).verdict.pass, false);
  assert.equal(probe({ entry, allow: [] }).verdict.pass, false);
  assert.equal(probe({ entry, allow: [pin], kit: [0, 6, 0, 0] }).verdict.pass, false);
});

test("A136 half-stroke follows the SVG transform, except non-scaling strokes", async () => {
  const { svgBoxes } = await import("../scripts/tooling/parity-svg-aa.mjs");
  const node = { getBoundingClientRect: () => ({ left: 9, right: 15, top: 9, bottom: 15 }),
    getScreenCTM: () => ({ a: 0, b: 2, c: -2, d: 0 }) };
  const root = { getBoundingClientRect: () => ({ left: 0, top: 0 }), querySelectorAll: () => [node] };
  const style = { stroke: "currentColor", strokeWidth: "2px" };
  const env = { document: { querySelector: () => root }, isSvg: () => true, getComputedStyle: () => style };
  const args = { root: ".graph", selectors: ["path.edge"], margin: 0, dpr: 1 };
  assert.deepEqual(svgBoxes(args, env), [{ left: 7, top: 7, right: 17, bottom: 17 }]);
  style.vectorEffect = "non-scaling-stroke";
  assert.deepEqual(svgBoxes(args, env), [{ left: 8, top: 8, right: 16, bottom: 16 }]);
});

test("A159 a marked base cannot hide a change outside the named child", () => {
  const entry = { base: 1, kit: { count: 0, delta: 0 }, v138: { count: 0, delta: 0 } };
  const load = name => name.endsWith(".rgba.gz") ? gzipSync(image([0, 0, 0, 0])) :
    name.endsWith(".png") ? png([2, 0, 0, 0]) : Buffer.from([1]);
  const run = n => probe({ entry, load, kit: [0, 0, 0, 0], v138: [n, 0, 0, 0] });
  assert.equal(run(2).verdict.pass, true);
  assert.equal(run(255).verdict.pass, false);
});

test("A162 badge changes have independent hard limits on two graph profiles only", () => {
  const badge = { left: 0, top: 0, right: 4, bottom: 1, badge: true };
  const record = { kit: { svgBoxes: [box, badge] }, v138: { svgBoxes: [box, badge] } };
  const check = (touch, kit, scale = 2) => probe({
    testKey: "j3graph/default/w412" + (touch ? "-touch" : "") + "-dpr1-s" + scale,
    allow: touch ? [] : dimensionAllow("default"),
    capture: { profile: { ...profile, scale, touch }, record,
      ...(!touch && { differences: dimensions, rectDeltas: s2Rects, facts: s2Facts }) }, kit, v138: [0, 0, 0, 0],
    entry: { rectDeltas: touch ? [] : s2Rects, badge: touch ? "Working" : "Review", kit: touch ? cap : { count: 0, delta: 0 },
      selectors: touch ? ["svg path"] : [], v138: { count: 0, delta: 0 } },
  });
  assert.equal(check(false, [1, 0, 0, 0]).verdict.pass, true);
  assert.equal(check(false, [1, 0, 0, 1]).verdict.pass, false);
  assert.equal(check(true, [1, 5, 0, 1]).verdict.pass, true);
  assert.equal(check(true, [2, 5, 0, 0]).verdict.pass, false);
  assert.equal(check(true, [0, 5, 1, 0]).verdict.pass, false);
  assert.equal(check(true, [1, 0, 0, 0], 1.15).verdict.pass, false);
});

// Kit variant be78b375, hosted runs 50937306830 and 50937306873: [x, y, channel delta] against the reference.
test("A162 allows two shade steps only at the two measured pixels beside the touch Working icon", async () => {
  const { checkSvgAA, svgCaptures } = await import("../scripts/tooling/parity-svg-aa.mjs");
  const touchKey = "j3graph/default/w412-touch-dpr1-s2";
  const entry = svgCaptures[touchKey];
  const v138 = readFileSync(new URL("../references/d082/j3graph_default_w412-touch-dpr1-s2.png", import.meta.url));
  const reference = gunzipSync(readFileSync(new URL(
    "../packages/ui/tests/parity/d082/j3graph_default_w412-touch-dpr1-s2.rgba.gz", import.meta.url)));
  const svgBoxes = [{ left: 209, top: 142, right: 222, bottom: 155 },
    { badge: true, left: 126, top: 75, right: 274, bottom: 247 }];
  const check = points => {
    const data = Buffer.from(reference);
    for (const [x, y, d] of points) {
      const i = (y * entry.width + x) * 4;
      data[i] += data[i] > 127 ? -d : d;
    }
    const size = `${entry.width}x${entry.height}`;
    return checkSvgAA(touchKey, entry, {
      differences: [], rectDeltas: [], facts: { valuesEqual: true, rectsEqual: true, rectDifferences: [] },
      pixels: { changed: points.length, v138Size: size, kitSize: size }, record: { kit: { svgBoxes }, v138: { svgBoxes } },
    }, { kit: PNG.sync.write({ width: entry.width, height: entry.height, data }), v138 }, "aws");
  };
  const svg = [[211, 143, 9], [212, 143, 8], [218, 143, 12], [219, 143, 2]];
  const result = check([[207, 143, 2], [206, 144, 1], ...svg]);
  assert.deepEqual(result.badge, { count: 2, delta: 2 });
  assert.deepEqual(result.kit, { count: 6, delta: 12 });
  assert.deepEqual(check([[206, 144, 1]]).badge, { count: 1, delta: 1 });
  for (const points of [
    [[207, 143, 3]], [[206, 144, 3]], // more than two steps
    [[208, 143, 2]], [[207, 144, 2]], [[206, 143, 2]], // two steps on any other chip pixel
    [[207, 143, 2], [206, 144, 1], [208, 143, 1]], // a third chip pixel
    [[207, 143, 2], [211, 143, 13]], // the SVG limit stays 4 / 12
  ]) assert.throws(() => check(points), /D-082 kit/, JSON.stringify(points));
});

test("D-082 registry rejects orphaned components, states and profiles", async () => {
  const { validateSvgKeys } = await import("../scripts/tooling/parity-svg-aa.mjs");
  assert.doesNotThrow(() => validateSvgKeys({ [key]: {} }));
  for (const bad of ["j3grap/default/w412-dpr1-s1.15", "j3graph/defalt/w412-dpr1-s1.15",
    "j3graph/default/w412-dpr2-s1.15", "j3graph/default/w412-touch-dpr1-s1.115"]) {
    assert.throws(() => validateSvgKeys({ [bad]: {} }), /D-082/);
  }
});
