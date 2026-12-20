// J3Avatar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 3: Small (24 px) and Medium (32 px) from #states, plus 40 px from #example.
// Note: #states card 3 ("Alt tint") applies the docs-page consumer class .alt-avatar (state-demo.js:72, i4.css:365,
// live-preview.js:27), which is not a J3Avatar prop (layout.js:341) and uses #1a0c0c outside the v5 palette.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-avatar`;
const usageRow = "#example .usage-spec[data-example=J3Avatar] > .j3-cluster";

export default {
  id: "j3avatar",
  route: "/components/j3avatar/",
  v138: { hash: "j3avatar" },
  kit: {
    fixture: "/tests/browser/parity-labels.ts",
    component: "J3Avatar",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    small: { inventory: "Small (24 px)", drive: "rest", v138: stateUnit(1), kit: "#pl-avatar-24" },
    medium: { inventory: "Medium (32 px)", drive: "rest", v138: stateUnit(2), kit: "#pl-avatar-32" },
    large: { inventory: "Large (40 px, Example)", drive: "rest", v138: `${usageRow} > .j3-avatar:nth-child(3)`, kit: "#pl-avatar-40" },
  },
  allow: [],
};
