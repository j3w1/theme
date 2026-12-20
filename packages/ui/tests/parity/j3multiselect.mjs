// C1 row 19. v1.38 state-demo.js uses the same three colours for every state.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-multiple`;
const kit = ".j3-multiselect:has(#parity-multiselect)";
export default {
  id: "j3multiselect",
  route: "/components/j3multiselect/",
  v138: { hash: "j3multiselect" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Multiselect",
    props: { id: "parity-multiselect", label: "Colours", options: ["Red", "Rose", "Mint"], modelValue: ["Red", "Rose"] },
  },
  parts: {
    root: ":scope",
    label: ":scope > :is(.j3-label, .j3-select-label)",
    chevron: ":scope .j3-chevron, :scope .j3-select-end svg",
  },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit, props: { modelValue: [] } },
    selected: { inventory: "Selected", drive: "rest", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [],
};
