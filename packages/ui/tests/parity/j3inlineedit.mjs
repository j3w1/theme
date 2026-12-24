// J3InlineEdit against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 13 draws Read (click to edit), Editing (Enter / Esc) and Disabled (38%) in the States card.
// Unit 1 (Read) and Unit 3 (Disabled) render real .j3-inline-edit specimens sized to fit-content (no kit.width:
// "container" per A15). Unit 2 in v1.38's state-demo.js renders a standalone J3TextField stand-in rather than
// .j3-inline-edit.editing, so editing mode (with/without origin, Enter/Esc, Save/Cancel, invalid, narrow wrap) is
// measured directly against v1.38's real live edit mode in packages/ui/tests/browser/inline-edit.spec.mjs (A47.2).
// The read trigger reuses J3Button tertiary and inherits its line height, as v1.38's ghost button does (A280, #678).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-inline-edit`;
const kit = '[data-j3-cmp="J3InlineEdit"]:has(#parity-inline-edit)';

export default {
  id: "j3inlineedit",
  route: "/components/j3inlineedit/",
  v138: { hash: "j3inlineedit" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3InlineEdit",
    props: { id: "parity-inline-edit", label: "Name", modelValue: "Release" },
  },
  parts: {
    root: ":scope",
    trigger: ":scope > button",
  },
  states: {
    read: { inventory: "Read (click to edit)", drive: "rest", v138: unit(1), kit },
    "read-hover": { inventory: "Read (hover)", drive: "hover", target: "trigger", v138: unit(1), kit },
    "read-focus": { inventory: "Read (focus)", drive: "focus", target: "trigger", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%) under pointer", drive: "hover", target: "trigger", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [],
};
