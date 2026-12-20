// J3Textarea against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 9 draws Default, Focus, Read-only, Invalid and Disabled (38%) in the page's States card. Ruling A15
// and A73.3: kit.width "container" matches each .state-render cell's content width. On the States card v1.38 wraps
// each specimen in .bare-label (.bare-label > label clips the label out of flow so the rendered control is 64 px tall
// without a visible label); the kit omits the visible label prop to match that page layout, and compares Focus via
// real keyboard focus on unit 1 and A18 B2 via real pointer hover on Disabled.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = '[data-j3-cmp="J3Textarea"]:has(#parity-textarea)';

export default {
  id: "j3textarea",
  route: "/components/j3textarea/",
  v138: { hash: "j3textarea" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Textarea",
    props: { id: "parity-textarea", modelValue: "Plain notes." },
    width: "container",
  },
  parts: { root: ":scope", box: ":scope > div", control: ":scope textarea" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    focus: { inventory: "Focus", drive: "focus", target: "control", v138: unit(1), kit },
    readonly: { inventory: "Read-only", drive: "rest", v138: unit(3), kit, props: { modelValue: "Immutable log.", readonly: true } },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(4), kit, props: { modelValue: "", error: "Summary required." } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(5), kit, props: { modelValue: "Locked text.", disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%)", drive: "hover", v138: unit(5), kit, props: { modelValue: "Locked text.", disabled: true } },
  },
  allow: [],
};
