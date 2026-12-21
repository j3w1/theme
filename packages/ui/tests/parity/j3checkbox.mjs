// J3Checkbox against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 14 draws, in the page's States card: Focus around row (a held copy), Disabled off (38%), Disabled on
// (38%) and Accept release checklist (invalid, with the submit pulse); the card's first state is hidden. Ruling A15:
// rules scoped to docs-page containers never define the component and a held copy is never compared, so focus,
// hover and press are driven by real input on the usage specimen (an unchecked "Wrap long lines", whose card sets no
// value on it), and the card's own specimens are compared at rest. The parts are the root, the row's button and the
// box; v1.38 draws the label as the button's own text, so the button carries its values.
// P5 (#214) supplies the per-state props (checked, the error), the States card's width (kit.width) and the focus
// drive's target part. The consumer id lands on the row's button (#227), so the kit root is the J3Checkbox that holds
// it. In the States card v1.38's root inherits the docs prose line height (18.4 px) where its own context gives 18 px,
// as the kit sets, and the invalid halo is the same colour serialised two ways: both wait on an Analyst ruling.
const usage = n => `#example .check-measure:nth-child(${n}) > .j3-check`;
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-check`;
const kit = '[data-j3-cmp="J3Checkbox"]:has(> #parity-checkbox)';

export default {
  id: "j3checkbox",
  route: "/components/j3checkbox/",
  v138: { hash: "j3checkbox" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Checkbox",
    props: { id: "parity-checkbox" },
    // The label and the native disabled attribute of each v1.38 specimen.
    copy: { label: { part: "control", text: true }, disabled: { part: "control", attribute: "disabled" } },
    // P5: the kit holder takes the width of the specimen's container, as the States card lays it out.
    width: "container",
  },
  parts: { root: ":scope", control: ":scope > button", box: ":scope > button > span:first-child" },
  states: {
    rest: { inventory: "Rest (usage specimen, unchecked)", drive: "rest", v138: usage(1), kit },
    hover: { inventory: "Hover (usage specimen)", drive: "hover", v138: usage(1), kit },
    pressed: { inventory: "Pressed (usage specimen)", drive: "pressed", v138: usage(1), kit },
    // P5: Tab focuses the row's button, so the drive targets that part; the v5 tool focuses the root and cannot.
    focus: { inventory: "Focus around row", drive: "focus", target: "control", v138: usage(1), kit },
    checked: { inventory: "Checked (usage specimen)", drive: "rest", v138: usage(2), kit, props: { modelValue: true } },
    "disabled-off": { inventory: "Disabled off (38%)", drive: "rest", v138: unit(3), kit },
    "disabled-on": { inventory: "Disabled on (38%)", drive: "rest", v138: unit(4), kit, props: { modelValue: true } },
    invalid: {
      inventory: "States (disabled 38% & invalid with submit halo pulse): Accept release checklist", drive: "rest", v138: unit(5), kit,
      props: { error: "Confirm the checklist before publishing." },
    },
  },
  allow: [],
};
