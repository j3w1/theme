// J3Graph against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 20 renders via #states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack
// (Usage.vue:490-496: groupedNodes, teams, groupedLinks, modelValue="plan", height=520, graphLegend).
// Parity runs with reducedMotion="reduce", so live comet animation on the "Draft" link is deterministically paused on both sides.
// Analyst A120: edge-hot focus state pins the permanent value-only background difference (#140a0a vs color.v5.selected #140808).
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
    edge: '.j3-graph svg > g[tabindex="0"]:first-of-type',
    endpointBody: ".j3-graph button:nth-of-type(2) .j3-node-body, .j3-graph button:nth-of-type(2) .j3-node-chip-body",
  },
  states: {
    default: {
      inventory: "Default",
      drive: "rest",
      v138,
      kit,
    },
    "edge-hot": {
      inventory: "Default (edge hot on focus)",
      drive: "focus",
      target: "edge",
      v138,
      kit,
    },
  },
  allow: [
    {
      id: "a120-edge-hot-endpoint-bg",
      ruling: "Analyst A120: map .j3-node.is-edge-hot .j3-node-body fill to color.v5.selected",
      cause: "A120: star 212 forbids a near-identical role; v1.38 literal mapped to color.v5.selected",
      removalTrigger: "permanent",
      state: "edge-hot",
      part: "endpointBody",
      property: "background-color",
      v138: "rgb(20, 10, 10)",
      kit: "rgb(20, 8, 8)",
    },
  ],
};
