// J3Textarea against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 9 draws Default, Focus, Read-only, Invalid and Disabled (38%) in the page's States card. Ruling A15:
// rules scoped to docs-page containers never define the component; the Default specimen is compared in place at rest.
// This description covers what the tool can drive today (rest). It cannot yet express, and text-field.spec.mjs measures
// against v1.38 instead (Dec 19, run c106):
// - Read-only, Invalid and Disabled: every state gets the same kit props;
// - Focus: the tool focuses the state's root, which for a field is not focusable, and parts are shared by all states;
// - the width: the v1.38 specimen stretches to its .state-render cell and the fixture holder sizes the kit to content;
// - the label: on the States card a page rule (.state-render .bare-label > label) takes v1.38's label out of the flow
//   and clips it, so the specimen is 64 px tall without it; the kit fixture cannot apply that page layout.
const specimen = "#states .state-unit:nth-child(1) > .state-render > .j3-field";
const kit = '[data-j3-cmp="J3Textarea"]:has(#parity-textarea)';

export default {
  id: "j3textarea",
  route: "/components/j3textarea/",
  v138: { hash: "j3textarea" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Textarea",
    props: { id: "parity-textarea" },
    // The label and value of the v1.38 specimen.
    copy: { label: { part: "label", text: true }, modelValue: { part: "control", attribute: "value" } },
  },
  parts: { root: ":scope", label: ":scope > label", box: ":scope > div", control: ":scope textarea" },
  states: {
    rest: { inventory: "Default", drive: "rest", v138: specimen, kit },
  },
  allow: [],
};
