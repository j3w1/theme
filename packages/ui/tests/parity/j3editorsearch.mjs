// J3EditorSearch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 13: Matches found and Zero matches in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-find`;

export default {
  id: "j3editorsearch",
  route: "/components/j3editorsearch/",
  v138: { hash: "j3editorsearch" },
  kit: {
    fixture: "/tests/browser/parity-code-editor.ts",
    component: "J3EditorSearch",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    toggle: ":is(.j3-find-toggle, .j3-editor-search-toggle)",
    rows: ":is(.j3-find-rows, .j3-editor-search-rows)",
    row: ":is(.j3-find-row, .j3-editor-search-row)",
    field: ":is(.j3-find-field, .j3-editor-search-field)",
    count: ":is(.j3-find-count, .j3-editor-search-count)",
  },
  states: {
    matches: { inventory: "Matches found", drive: "rest", v138: stateUnit(1), kit: "#pc-es-matches" },
    zero: { inventory: "Zero matches", drive: "rest", v138: stateUnit(2), kit: "#pc-es-zero" },
  },
  allow: [],
};
