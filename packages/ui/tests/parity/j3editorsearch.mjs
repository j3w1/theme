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
    count: ":is(.j3-find-count, .j3-editor-search-count)",
  },
  states: {
    matches: { inventory: "Matches found", drive: "rest", v138: exampleUnit(1), kit: "#pc-es-matches" },
    replace: { inventory: "Replace (#example)", drive: "rest", v138: exampleUnit(2), kit: "#pc-es-replace" },
    zero: { inventory: "Zero matches", drive: "rest", v138: stateUnit(2), kit: "#pc-es-zero" },
  },
  allow: [
    {
      id: "a78-editor-search-button-label-rounding",
      kind: "named",
      ruling: "Analyst A78 (#430): J3Button omits v1.38's <span class=label> wrapper, causing 1 px vertical text rounding inside J3Button labels at fractional scales until C1 lands #430",
      cause: "62 captures across s1.3 (54) and dpr 2 at s0.8 (5) / s1.15 (3) differ strictly inside J3Button text labels (Aa, ab, .*, ↑, ↓, Replace, All); every J3EditorSearch-owned part (toggle, inputs, borders, count, close button) matches at 0 px (300/300 valuesEqual and rectsEqual; s1 60/60 and s2 60/60 pass).",
      removalTrigger: 430,
      scope: { states: ["matches", "replace", "zero"], scales: [0.8, 1.15, 1.3] },
      count: 62,
    },
  ],
};
