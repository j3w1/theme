// J3Money against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 37 draws Inflow (mint + sign), Outflow (danger + sign), Zero / neutral and Disabled (38%) in the
// page's States card (#states). With P5 (#221) kit.width: "container", the kit holder takes each .state-render cell's
// measured width so all four states compare at their exact v1.38 layout width across viewports and text scales.
const unit = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-money`;
const kit = "#parity-money";

export default {
  id: "j3money",
  route: "/components/j3money/",
  v138: { hash: "j3money" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Money",
    props: { id: "parity-money", signed: true },
    width: "container",
  },
  parts: { root: ":scope" },
  states: {
    inflow: { inventory: "Inflow (mint + sign)", drive: "rest", v138: unit(1), kit, props: { amount: 1240 } },
    outflow: { inventory: "Outflow (danger + sign)", drive: "rest", v138: unit(2), kit, props: { amount: -318.5 } },
    zero: { inventory: "Zero / neutral", drive: "rest", v138: unit(3), kit, props: { amount: 0 } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(4), kit, props: { amount: 120, disabled: true } },
  },
  allow: [],
};
