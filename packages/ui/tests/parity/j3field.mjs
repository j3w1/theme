// J3Field against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 26 draws With help, Invalid and Disabled (38%) in the page's States card. Ruling A15: rules scoped to
// docs-page containers never define the component; each specimen is compared at rest by its own computed cascade.
// The kit side holds a J3TextField, as v1.38's specimens do (tests/browser/parity-field.ts), at the width of the card's
// cell.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = "#parity-field";

export default {
  id: "j3field",
  route: "/components/j3field/",
  v138: { hash: "j3field" },
  kit: {
    fixture: "/tests/browser/parity-field.ts",
    component: "J3Field",
    width: "container",
    props: { id: "parity-field" },
    copy: { label: { part: "label", text: true } },
  },
  // The required mark and the counter appear only in the usage specimens, not in an inventory state, and every part
  // must match once in every state; field.spec.mjs measures them against v1.38.
  parts: { root: ":scope", label: ":scope > .j3-field-head > label", message: ":scope > :last-child" },
  states: {
    help: { inventory: "With help", drive: "rest", v138: unit(1), kit, props: { hint: "Protected default." } },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(2), kit, props: { error: "No spaces allowed." } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { hint: "Locked by policy.", disabled: true } },
  },
  allow: [],
};
