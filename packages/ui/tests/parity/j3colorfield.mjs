// J3ColorField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 22 draws Default, Invalid hex and Disabled (38%) in the States card: "Accent" with
// value "#f73f35" (Default/Disabled) or "#F00" (Invalid hex). Ruling A15: hover and focus are driven
// by real input on the live Default specimen, and Disabled hover checks A18 B2 under a real pointer.
// Ruling A73.3: kit.width "container" mirrors each .state-render cell's content width so narrow
// viewports and scale 2 wrap identically.
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .j3-color`;
const kit = '[data-j3-cmp="J3ColorField"]:has(#parity-color-field)';

export default {
  id: "j3colorfield",
  route: "/components/j3colorfield/",
  v138: { hash: "j3colorfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3ColorField",
    props: { id: "parity-color-field", label: "Accent", modelValue: "#f73f35" },
    width: "container",
  },
  parts: {
    root: ":scope",
    label: ":scope label",
    box: ":scope .input-box, :scope .j3-text-field-box",
    preview: ":scope .j3-color-preview, :scope .j3-color-field-preview",
    control: ":scope input",
    trigger: ":scope button.j3-open-picker, :scope button.j3-color-field-open",
    swatches: ':scope [role="radiogroup"]',
    swatch1: ':scope [role="radiogroup"] > :nth-child(1) > button[role="radio"]',
    swatch6: ':scope [role="radiogroup"] > :nth-child(6) > button[role="radio"]',
  },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover (Default input box)", drive: "hover", target: "control", v138: unit(1), kit },
    "trigger-hover": { inventory: "Hover (Default picker button)", drive: "hover", target: "trigger", v138: unit(1), kit },
    focus: { inventory: "Focus (Default input)", drive: "focus", target: "control", v138: unit(1), kit },
    "trigger-focus": { inventory: "Focus (Default picker button)", drive: "focus", target: "trigger", v138: unit(1), kit },
    invalid: { inventory: "Invalid hex", drive: "rest", v138: unit(2), kit, props: { modelValue: "#F00" } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
    "disabled-hover": {
      inventory: "Disabled (38%)",
      drive: "hover",
      target: "box",
      v138: unit(3),
      kit,
      props: { disabled: true },
    },
  },
  allow: [],
};
