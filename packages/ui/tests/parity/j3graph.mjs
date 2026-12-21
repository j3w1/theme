// J3Graph against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 20 has one state rendered via #states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack
// (Usage.vue:490-496: groupedNodes, teams, groupedLinks, modelValue="plan", height=520, graphLegend).
// Parity runs with reducedMotion="reduce", so live comet animation on the "Draft" link is deterministically paused on both sides.
// Resting #states specimen only (edge-hot hover highlight follows Analyst A120 on color.v5.selected).
const v138 = "#states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack";
const kit = "#pg-graph";

export default {
  id: "j3graph",
  route: "/components/j3graph/",
  v138: { hash: "j3graph" },
  kit: {
    fixture: "/tests/browser/parity-graph.ts",
    component: "J3Graph",
    props: {},
    width: "container",
  },
  parts: {
    root: ":scope",
    viewport: ".j3-graph",
  },
  states: {
    default: {
      inventory: "Default",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [],
};
