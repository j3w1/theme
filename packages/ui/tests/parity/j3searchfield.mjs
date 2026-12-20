// J3SearchField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 11 draws Empty, With query, Loading and Disabled (38%) in the page's States card: "Search tokens" with
// the placeholder "Find a token", empty or "red". Ruling A15: rules scoped to docs-page containers never define the
// component, and no such rule reaches the search field's parts, so the Empty and With query specimens are compared in
// place with real input on both sides; their label, query and placeholder are copied per state.
// This description covers what the tool can drive today (rest and hover of Empty and With query). It cannot yet
// express, and search-field.spec.mjs measures against v1.38 instead (P5, #214):
// - Loading and Disabled: every state gets the same kit props, and loading and disabled are props, not copied text;
// - the width: the v1.38 specimen stretches to its .state-render cell (234 px at 1440) and the fixture holder sizes the
//   kit to its content, so the root, box and input widths differ until the tool passes the cell's width;
// - the clear x: parts must match in every state and Empty has none;
// - Focus: the tool focuses the state's root, which for a field is not focusable.
// The kit's id prop reaches its input (every attribute but class and style does), so the kit root is found by it.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .field.search`;
const kit = '[data-j3-cmp="J3SearchField"]:has(#parity-search-field)';

export default {
  id: "j3searchfield",
  route: "/components/j3searchfield/",
  v138: { hash: "j3searchfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3SearchField",
    props: { id: "parity-search-field" },
    // The label, query and placeholder of each v1.38 specimen.
    copy: {
      label: { part: "label", text: true },
      modelValue: { part: "control", attribute: "value" },
      placeholder: { part: "control", attribute: "placeholder" },
    },
  },
  parts: { root: ":scope", label: ":scope > label", box: ":scope > div", lens: ":scope > div > :first-child", control: ":scope > div > input" },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit },
    "empty-hover": { inventory: "Empty", drive: "hover", v138: unit(1), kit },
    query: { inventory: "With query", drive: "rest", v138: unit(2), kit },
    "query-hover": { inventory: "With query", drive: "hover", v138: unit(2), kit },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
