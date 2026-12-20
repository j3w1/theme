// J3Money against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 37 states: Inflow (mint + sign), Outflow (danger + sign), Zero / neutral, Disabled (38%).
// Inflow, Outflow and Zero/neutral are taken from #example .j3-cluster where they keep their natural content width
// (A15: .state-render is a grid cell that stretches inline-flex children to 234 px; P5 #221 adds container width).
// Disabled (38%) exists only in #states .state-unit:nth-child(4), so its width reflects the .state-render stretch
// until P5 (#221) lands, while all computed styles (color, opacity, font-size, line-height, font-weight) match.
const example = n => `#example .usage-spec[data-example=J3Money] > .j3-cluster > .j3-money:nth-child(${n})`;
const disabledState = "#states .state-unit:nth-child(4) > .state-render > .j3-money";

export default {
  id: "j3money",
  route: "/components/j3money/",
  v138: { hash: "j3money" },
  kit: {
    fixture: "/tests/browser/parity-money.ts",
    component: "J3Money",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    inflow: { inventory: "Inflow (mint + sign)", drive: "rest", v138: example(1), kit: "#pm-inflow" },
    outflow: { inventory: "Outflow (danger + sign)", drive: "rest", v138: example(2), kit: "#pm-outflow" },
    zero: { inventory: "Zero / neutral", drive: "rest", v138: example(3), kit: "#pm-zero" },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: disabledState, kit: "#pm-disabled" },
  },
  allow: [],
};
