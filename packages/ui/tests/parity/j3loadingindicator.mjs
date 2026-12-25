// J3LoadingIndicator against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 32 draws 12 px inline, 16 px default and 24 px block in the page's States card (#states). Under the
// visual settings' reducedMotion: "reduce" and animations: "disabled", the ring sits at its initial angle on both sides.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-compact`;
const kit = "#parity-loading-indicator";

export default {
  id: "j3loadingindicator",
  route: "/components/j3loadingindicator/",
  v138: { hash: "j3loadingindicator" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3LoadingIndicator",
    props: { id: "parity-loading-indicator", label: "Syncing" },
  },
  parts: {
    root: ":scope",
  },
  states: {
    "inline-12": { inventory: "12 px inline", drive: "rest", v138: unit(1), kit, props: { size: "sm" } },
    "default-16": { inventory: "16 px default", drive: "rest", v138: unit(2), kit, props: { size: "md" } },
    "block-24": { inventory: "24 px block", drive: "rest", v138: unit(3), kit, props: { size: "lg" } },
  },
  allow: [],
};
