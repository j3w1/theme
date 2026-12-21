// J3Graph against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 20 renders via #states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack
// (Usage.vue:490-496: groupedNodes, teams, groupedLinks, modelValue="plan", height=520, graphLegend).
// Parity runs with reducedMotion="reduce", so live comet animation on the "Draft" link is deterministically paused on both sides.
// Analyst A120: edge-hot focus state pins the permanent value-only background difference (#140a0a vs color.v5.selected #140808).
// Analyst A59(b): three narrow DPR-1 default captures have 6 antialiased pixels strictly on the 9x9 Working J3Status SVG glyph
// inside Planner due to v1.38 div.usage-spec subpixel placement shift (dy -0.09375 / +0.203125 / -0.0625) with valuesEqual && rectsEqual
// and 0 changed pixels at DPR 1.25 / 1.5 / 2 (exact pins from hosted parity run 50765062979).
const v138 = "#states .usage-spec[data-example=J3Graph] > .j3-stack > .j3-stack";
const kit = "#pg-graph";
const A59B_RULING =
  "Analyst A59(b): v1.38 div.usage-spec subpixel shift (dy -0.09375 / +0.203125 / -0.0625 at DPR 1 w412) produces 6 antialiased pixels on the 9x9 Working J3Status SVG glyph with bit-identical computed values and rects";
const A59B_CAUSE =
  "v1.38 div.usage-spec subpixel placement shift at DPR 1 w412 causes 6 antialiased pixels on the identical 9x9 Working J3Status SVG path inside Planner while all computed values and rects match exactly (0 px at DPR 1.25/1.5/2).";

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
    {
      id: "a59b-default-w412-dpr1-working-glyph",
      ruling: A59B_RULING,
      cause: A59B_CAUSE,
      removalTrigger: "permanent",
      state: "default",
      width: 412,
      dpr: 1,
      pixels: {
        "w412-dpr1-s1.15": {
          v138Size: "370x700",
          kitSize: "370x700",
          v138Sha256: "4ac4e630d7c06e8c24251286e03302a574d0fba43dac213e617471affbc8f4e7",
          kitSha256: "807b2f96d46f3509ffe40ee9d45be88ee4a37f97f57fb29589527ce7bd1ca155",
          changed: 6,
          maxChannelDelta: 22,
        },
        "w412-dpr1-s1.3": {
          v138Size: "370x700",
          kitSize: "370x700",
          v138Sha256: "aca69a1694320de20c2d914ad03a2d7d66004530347c6a7503711b792f97b5dc",
          kitSha256: "42f011323dd873d5bf34e31cea1fa9dae64b0c835ec30997329b251c65625f56",
          changed: 6,
          maxChannelDelta: 13,
        },
        "w412-touch-dpr1-s2": {
          v138Size: "374x731",
          kitSize: "374x731",
          v138Sha256: "b9ecc3deb7286e45c5a16d7fda6427d07c962e51b7565b81ce559cf95d42dfd7",
          kitSha256: "be78b375a5f16281d820aff1e8fd3ef9c8b0cb0ac31eacd711b1733651e2fcf3",
          changed: 6,
          maxChannelDelta: 12,
        },
      },
    },
  ],
};
