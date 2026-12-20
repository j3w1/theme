// J3Progress against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 30 draws Determinate (68%) and Indeterminate (30% slide) in the States card (#states) and the
// 416 px caption layout in #example. Under visual settings' reducedMotion: "reduce", indeterminate progress stops
// centred at 30% width on both sides.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-progress`;
const example = n => `#example .usage-spec[data-example=J3Progress] > .j3-stack > .j3-progress.has-caption:nth-of-type(${n})`;

export default {
  id: "j3progress",
  route: "/components/j3progress/",
  v138: { hash: "j3progress" },
  kit: {
    fixture: "/tests/browser/parity-progress.ts",
    component: "J3Progress",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    determinate: { inventory: "Determinate (68%)", drive: "rest", v138: unit(1), kit: "#pp-prog-det" },
    indeterminate: { inventory: "Indeterminate (30% slide)", drive: "rest", v138: unit(2), kit: "#pp-prog-indet" },
    "caption-determinate": { inventory: "Determinate (68%): caption", drive: "rest", v138: example(1), kit: "#pp-prog-cap-det" },
    "caption-indeterminate": { inventory: "Indeterminate (30% slide): caption", drive: "rest", v138: example(3), kit: "#pp-prog-cap-indet" },
  },
  allow: [],
};
