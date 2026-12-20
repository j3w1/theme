// J3InlineEdit against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 13 draws Read (click to edit), Editing (Enter / Esc) and Disabled (38%) in the States card.
// Unit 1 (Read) and Unit 3 (Disabled) render real .j3-inline-edit specimens sized to fit-content (no kit.width:
// "container" per A15). Unit 2 in v1.38's state-demo.js renders a standalone J3TextField stand-in rather than
// .j3-inline-edit.editing, so editing mode (with/without origin, Enter/Esc, Save/Cancel, invalid, narrow wrap) is
// measured directly against v1.38's real live edit mode in packages/ui/tests/browser/inline-edit.spec.mjs (A47.2).
// The read trigger reuses J3Button tertiary (A63(b)/A65: 22 px line-height at scale 1 vs v1.38 ghost's 18 px, while
// both remain 24 px tall at every scale).
const PERMANENT = "permanent";
const triggerLineRuling = "Analyst A63(b) / A65, permanent. J3Button tertiary uses a 22 px line-height at scale 1 (17.6 / 25.3 / 28.6 / 44 px across scales) while v1.38 ghost inherits 18 px (14.4 / 20.7 / 23.4 / 36 px). Both stay 24 px tall at every scale.";
const triggerLineCause = "J3Button tertiary keeps its 22 px line-height at scale 1 while v1.38's ghost inline-edit trigger inherits body 18 px (A63(b)/A65).";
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
  allow: [
    { id: "a63b-trigger-line-height-s0-8", ruling: triggerLineRuling, cause: triggerLineCause, removalTrigger: PERMANENT, scale: 0.8, part: "trigger", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { id: "a63b-trigger-line-height-s1", ruling: triggerLineRuling, cause: triggerLineCause, removalTrigger: PERMANENT, scale: 1, part: "trigger", property: "line-height", v138: "18px", kit: "22px" },
    { id: "a63b-trigger-line-height-s1-15", ruling: triggerLineRuling, cause: triggerLineCause, removalTrigger: PERMANENT, scale: 1.15, part: "trigger", property: "line-height", v138: "20.7px", kit: "25.3px" },
    { id: "a63b-trigger-line-height-s1-3", ruling: triggerLineRuling, cause: triggerLineCause, removalTrigger: PERMANENT, scale: 1.3, part: "trigger", property: "line-height", v138: "23.4px", kit: "28.6px" },
    { id: "a63b-trigger-line-height-s2", ruling: triggerLineRuling, cause: triggerLineCause, removalTrigger: PERMANENT, scale: 2, part: "trigger", property: "line-height", v138: "36px", kit: "44px" },
  ],
};
