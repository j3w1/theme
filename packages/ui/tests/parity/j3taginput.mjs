// J3TagInput against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 12 draws Empty, Populated and Disabled (38%) in the page's States card (#j3taginput).
// All three specimens stretch to their .state-render cell (kit.width: "container", A15). Per-state props set the
// tags and disabled flag (#214), using declared props plus the id hook only (#267). Hover and focus are real input
// driven on the box and input parts. Chips reuse J3Chip as-is (A78/A81); suggestions and invalid/readonly states
// are verified in packages/ui/tests/browser/tag-input.spec.mjs.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-field`;
const kit = '[data-j3-cmp="J3TagInput"]:has(#parity-tag-input)';

export default {
  id: "j3taginput",
  route: "/components/j3taginput/",
  v138: { hash: "j3taginput" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TagInput",
    props: { id: "parity-tag-input", label: "Labels" },
    width: "container",
  },
  parts: {
    root: ":scope",
    box: ":scope > div",
    control: ":scope > div > input",
  },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit, props: { modelValue: [] } },
    "empty-hover": { inventory: "Empty (hover)", drive: "hover", target: "box", v138: unit(1), kit, props: { modelValue: [] } },
    "empty-focus": { inventory: "Empty (focus)", drive: "focus", target: "control", v138: unit(1), kit, props: { modelValue: [] } },
    populated: { inventory: "Populated", drive: "rest", v138: unit(2), kit, props: { modelValue: ["Review", "Draft"] } },
    "populated-focus": { inventory: "Populated (focus)", drive: "focus", target: "control", v138: unit(2), kit, props: { modelValue: ["Review", "Draft"] } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { modelValue: ["Review", "Draft"], disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%) under pointer", drive: "hover", target: "box", v138: unit(3), kit, props: { modelValue: ["Review", "Draft"], disabled: true } },
  },
  allow: [],
};
