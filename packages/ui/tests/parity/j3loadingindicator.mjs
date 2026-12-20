// J3LoadingIndicator against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 32 draws 12 px inline, 16 px default and 24 px block in the page's States card (#states). Under the
// visual settings' reducedMotion: "reduce" and animations: "disabled", the ring sits at its initial angle on both sides.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-compact`;

export default {
  id: "j3loadingindicator",
  route: "/components/j3loadingindicator/",
  v138: { hash: "j3loadingindicator" },
  kit: {
    fixture: "/tests/browser/parity-progress.ts",
    component: "J3LoadingIndicator",
    props: {},
  },
  parts: {
    root: ":scope",
  },
  states: {
    "inline-12": { inventory: "12 px inline", drive: "rest", v138: unit(1), kit: "#pp-load-sm" },
    "default-16": { inventory: "16 px default", drive: "rest", v138: unit(2), kit: "#pp-load-md" },
    "block-24": { inventory: "24 px block", drive: "rest", v138: unit(3), kit: "#pp-load-lg" },
  },
  allow: [],
};
