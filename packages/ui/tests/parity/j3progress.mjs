// J3Progress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 30 draws Determinate (68%) and Indeterminate (30% slide) in the States card (#states) and the
// caption layout in #example. Under visual settings' reducedMotion: "reduce", indeterminate progress stops centred at
// 30% width on both sides. With P5 (#221) kit.width: "container", the kit holder takes each specimen's container width
// across viewports. In #example, <article class="j3-prose"> applies .j3-prose small (html:3502, 11 px) over
// .j3-progress-head > small (html:2047, 0.923077rem = 12 px); the kit follows the unscoped component rule (A15);
// the readout is a part of the two caption states, and its differences are exact entries in allow (A523).
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-progress`;
const example = n => `#example .usage-spec[data-example=J3Progress] > .j3-stack > .j3-progress.has-caption:nth-of-type(${n})`;
const kit = "#parity-progress";
const readout = ":scope > .j3-progress-head > small";

export default {
  id: "j3progress",
  route: "/components/j3progress/",
  v138: { hash: "j3progress" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Progress",
    props: { id: "parity-progress" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    determinate: { inventory: "Determinate (68%)", drive: "rest", v138: unit(1), kit, props: { label: "Publishing", value: 68 } },
    indeterminate: { inventory: "Indeterminate (30% slide)", drive: "rest", v138: unit(2), kit, props: { label: "Publishing" } },
    "caption-determinate": {
      inventory: "Determinate (68%): caption", drive: "rest", v138: example(1), kit,
      parts: { readout },
      props: { caption: "Packing @j3w1/ui tarball (3 px solid red · 100 ms)", label: "Packing release", value: 68 },
    },
    "caption-indeterminate": {
      inventory: "Indeterminate (30% slide): caption", drive: "rest", v138: example(3), kit,
      parts: { readout },
      props: { caption: "Indeterminate (30% solid red segment · 1.1 s per loop)", label: "Working" },
    },
  },
  allow: [],
};
