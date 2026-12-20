// J3TextField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 8 draws Default, Hover (border only), Focus, Read-only, Invalid, Busy (inline ring) and Disabled (38%)
// in the page's States card. Ruling A15: rules scoped to docs-page containers never define the component, and no such
// rule reaches the text field's parts, so the Default specimen is compared in place with real input on both sides; the
// held copies (.hold-hover, .hold-focus) are not compared. This description covers what the tool can drive today
// (rest and hover). It cannot yet express, and text-field.spec.mjs measures against v1.38 instead (Dec 19, run c106):
// - Read-only, Invalid, Busy and Disabled: every state gets the same kit props;
// - Focus: the tool focuses the state's root, which for a field is not focusable, and parts are shared by all states;
// - the width: the v1.38 specimen stretches to its .state-render cell (234, 227.33, 358 or 362 px) and the fixture
//   holder sizes the kit to its content.
const specimen = "#states .state-unit:nth-child(1) > .state-render > .field";
const kit = '[data-j3-cmp="J3TextField"]:has(#parity-textfield)';

export default {
  id: "j3textfield",
  route: "/components/j3textfield/",
  v138: { hash: "j3textfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TextField",
    props: { id: "parity-textfield" },
    // The label and value of the v1.38 specimen.
    copy: { label: { part: "label", text: true }, modelValue: { part: "control", attribute: "value" } },
  },
  parts: { root: ":scope", label: ":scope > label", box: ":scope > div", control: ":scope > div > input" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: specimen, kit },
    hover: { inventory: "Hover (border only)", drive: "hover", v138: specimen, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
