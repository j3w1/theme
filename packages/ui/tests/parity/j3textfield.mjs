// J3TextField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 8 draws Default, Hover (border only), Focus, Read-only, Invalid, Busy (inline ring) and Disabled (38%)
// in the page's States card. Ruling A15: rules scoped to docs-page containers never define the component; A73.3 gives
// the kit holder each .state-render cell's content width (kit.width: "container"). Held copies (.hold-hover,
// .hold-focus) are never compared: Hover and Focus are driven by real pointer and keyboard input on the Default
// specimen, and Disabled hover checks A18 B2 under a real pointer.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .field`;
const kit = '[data-j3-cmp="J3TextField"]:has(#parity-textfield)';

export default {
  id: "j3textfield",
  route: "/components/j3textfield/",
  v138: { hash: "j3textfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TextField",
    props: { id: "parity-textfield", label: "Repository", modelValue: "theme" },
    width: "container",
  },
  parts: { root: ":scope", label: ":scope > label", box: ":scope > div", control: ":scope > div > input" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover (border only)", drive: "hover", v138: unit(1), kit },
    focus: { inventory: "Focus", drive: "focus", target: "control", v138: unit(1), kit },
    readonly: { inventory: "Read-only", drive: "rest", v138: unit(4), kit, props: { readonly: true } },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(5), kit, props: { error: "Lowercase letters only." } },
    busy: { inventory: "Busy (inline ring)", drive: "rest", v138: unit(6), kit, props: { loading: true } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(7), kit, props: { disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%)", drive: "hover", v138: unit(7), kit, props: { disabled: true } },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
