// J3Field against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 26 draws With help, Invalid and Disabled (38%) in the page's States card. Ruling A15: rules scoped to
// docs-page containers never define the component; each specimen is compared at rest by its own computed cascade.
// This description cannot pass yet, for three reasons outside the field's own CSS (issue #206, Dec 19 run c105):
// - every v1.38 specimen holds a J3TextField, which the kit does not ship yet, so the kit slot is the value text and
//   the crops differ by the control (66 px tall against 60 px);
// - the tool gives every state the same kit props and takes per-state values only from copy, so the v1.38 message
//   line goes to hint in every state: the Invalid capture draws the error text as help, and Disabled cannot be set
//   without a control part;
// - the specimens stretch to the .state-render cell (234, 227.33 or 240 px) and the fixture holder sizes the kit to
//   its content, and the tool passes no width.
// The root, label and help values match in every capture of that run; no difference is allow-listed.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = "#parity-field";

export default {
  id: "j3field",
  route: "/components/j3field/",
  v138: { hash: "j3field" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Field",
    props: { id: "parity-field" },
    // The label and the line under the control of each v1.38 specimen.
    copy: { label: { part: "label", text: true }, hint: { part: "message", text: true } },
    slot: "main",
  },
  // The required mark and the counter appear only in the usage specimens, not in an inventory state, and every part
  // must match once in every state; field.spec.mjs measures them against v1.38.
  parts: { root: ":scope", label: ":scope > .j3-field-head > label", message: ":scope > :last-child" },
  states: {
    help: { inventory: "With help", drive: "rest", v138: unit(1), kit },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit },
  },
  allow: [],
};
