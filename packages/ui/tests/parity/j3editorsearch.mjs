// J3EditorSearch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 13 (Analyst A73): Matches found and Replace via #example (.find-examples, 150 px field);
// Zero matches via #states with matching fixture-only .state-grid 72 px layout (docs-site-v1.38.html:6145-6146).
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-find`;
const exampleUnit = (n) => `#example .find-examples > .j3-find:nth-of-type(${n})`;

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
    row: ":is(.j3-find-row, .j3-editor-search-row):first-child",
    field: ":is(.j3-find-row, .j3-editor-search-row):first-child :is(.j3-find-field, .j3-editor-search-field input)",
    mode: ':is(.j3-find-mode, .j3-editor-search-mode)[aria-label="Match case"]',
    count: ":is(.j3-find-count, .j3-editor-search-count)",
  },
  states: {
    matches: { inventory: "Matches found", drive: "rest", v138: exampleUnit(1), kit: "#pc-es-matches" },
    replace: { inventory: "Replace (#example)", drive: "rest", v138: exampleUnit(2), kit: "#pc-es-replace" },
    zero: { inventory: "Zero matches", drive: "rest", v138: stateUnit(2), kit: "#pc-es-zero" },
  },
  allow: [],
};
