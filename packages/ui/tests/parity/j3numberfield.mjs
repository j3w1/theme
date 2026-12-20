// J3NumberField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 10 draws Default, At min (− faded) and Disabled (38%) in the page's States card: "Workers", 0 to 10, at
// 5, 0 and 5. Ruling A15: rules scoped to docs-page containers never define the component, and no such rule reaches the
// number field's parts, so the Default specimen is compared in place with real input on both sides. The number field
// sizes itself to its parts on both sides (80 px at 1440), so the specimen cell's width does not reach it.
// This description covers what the tool can drive today (rest and hover). It cannot yet express, and
// number-field.spec.mjs measures against v1.38 instead (P5, #214):
// - At min and Disabled: every state gets the same kit props, and the value and disabled are props, not copied text;
// - Focus: the tool focuses the state's root, which for a field is not focusable.
// The kit's id prop reaches its input (every attribute but class and style does), so the kit root is found by it.
const specimen = "#states .state-unit:nth-child(1) > .state-render > .number-field";
const kit = '[data-j3-cmp="J3NumberField"]:has(#parity-number-field)';

export default {
  id: "j3numberfield",
  route: "/components/j3numberfield/",
  v138: { hash: "j3numberfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3NumberField",
    // The range and value of the v1.38 Default specimen (aria-valuemin, aria-valuemax and value at html States card).
    props: { id: "parity-number-field", min: 0, max: 10, modelValue: 5 },
    copy: { label: { part: "label", text: true } },
  },
  parts: {
    root: ":scope", label: ":scope > label", box: ":scope > div",
    decrease: ":scope > div > button:first-child", control: ":scope > div > input", increase: ":scope > div > button:last-child",
  },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: specimen, kit },
    hover: { inventory: "Default", drive: "hover", v138: specimen, kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
