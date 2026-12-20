// J3Checkbox against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 14 draws, in the page's States card: Focus around row (a held copy), Disabled off (38%), Disabled on
// (38%) and Accept release checklist (invalid, with the submit pulse); the card's first state is hidden. Ruling A15:
// rules scoped to docs-page containers never define the component and a held copy is never compared, so focus,
// hover and press are driven by real input on the usage specimen (an unchecked "Wrap long lines", whose card sets no
// value on it), and the card's own specimens are compared at rest. The parts are the root, the row's button and the
// box; v1.38 draws the label as the button's own text, so the button carries its values.
// What the v5 tool cannot express yet (issue #219, Dec 19): the per-state props below (checked, the error) and the
// States card's width (kit.width) and the focus drive's target part come with P5 #214. Until then Checked, Disabled on
// and Invalid render unchecked or valid on the kit side and differ, and Focus cannot reach :focus-visible on the root;
// Rest, Hover, Pressed and Disabled off are expressible now. In the States card v1.38's root inherits the docs prose
// line height (18.4 px) where its own context gives 18 px, as the kit sets; reported, not allow-listed. The invalid
// halo is the same colour on both sides, but the kit mixes v5 active with transparent, which Chromium serialises as
// color(srgb 0.898039 0.223529 0.207843 / 0.25) where v1.38's literal reads rgba(229, 57, 53, 0.25); reported, not
// allow-listed. No difference is allow-listed.
const usage = n => `#example .check-measure:nth-child(${n}) > .j3-check`;
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-check`;
const kit = "#parity-checkbox";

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
