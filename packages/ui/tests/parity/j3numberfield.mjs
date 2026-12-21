// J3NumberField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 10 draws Default, At min (− faded) and Disabled (38%) in the page's States card: "Workers", 0 to 10, at
// 5, 0 and 5. Setting kit.width to "container" (A73.3) places the kit inside v1.38's exact state-cell container width
// across viewports and text scales. Per-state props (#214) cover Default (rest, hover, focus on control), At min, and
// Disabled (rest and hover for A18 B2).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .number-field`;
const kit = '[data-j3-cmp="J3NumberField"]:has(#parity-number-field)';

export default {
  id: "j3numberfield",
  route: "/components/j3numberfield/",
  v138: { hash: "j3numberfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3NumberField",
    width: "container",
    props: { id: "parity-number-field", label: "Workers", min: 0, max: 10, modelValue: 5 },
  },
  parts: {
    root: ":scope", label: ":scope > label", box: ":scope > div",
    decrease: ":scope > div > button:first-child", control: ":scope > div > input", increase: ":scope > div > button:last-child",
  },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Default", drive: "hover", v138: unit(1), kit },
    focus: { inventory: "Default", drive: "focus", target: "control", v138: unit(1), kit },
    "at-min": { inventory: "At min (− faded)", drive: "rest", v138: unit(2), kit, props: { modelValue: 0 } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%)", drive: "hover", v138: unit(3), kit, props: { disabled: true } },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
