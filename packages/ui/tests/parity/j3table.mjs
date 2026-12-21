// J3Table against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Analyst A113 (A15): compares the un-hugged full-width #example specimen ("Order totals", catalog.js:91) across the
// full 100-profile matrix. #states .hug-table (html:6168) and #examples .table-states (html:6123, Examples.vue:290,
// 240 px CSS Grid holding empty and loading side by side) are docs-page layout (not comparable: docs grid, A15;
// tracked in #451 for kit width from a grid track and sibling cross-stretch); empty and loading computed values are
// verified directly against v1.38 in packages/ui/tests/browser/tables.spec.mjs (A47.2 / A53 route).
const PERMANENT = "permanent";
const A113_LINE_HEIGHT = "Analyst A113 (A50.1 / A53 / A82): v1.38 wraps the #example J3Table specimen inside .j3-prose, leaking 1.6 prose line-height (20.8 px at s1) onto .j3-table-wrap while the standalone kit uses body line-height (18 px at s1); inner table and pixels match at 0 changed px.";
const A113_LINE_HEIGHT_CAUSE = "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-table-wrap (docs page context, not component).";

const exampleTable = "#example .usage-spec[data-example=J3Table] > .j3-table-wrap";
const kit = "#parity-table";

const columns = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "State" },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18, state: "review", date: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", date: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", date: "Dec 11" },
];

export default {
  id: "j3table",
  route: "/components/j3table/",
  v138: { hash: "j3table" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Table",
    props: {
      id: "parity-table",
      label: "Order totals",
      columns,
      rows,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    table: "table",
    firstRow: "table tbody:first-of-type > tr:first-child",
  },
  states: {
    static: {
      inventory: "Static rows (no hover fill, un-hugged #example per A113)",
      drive: "rest",
      v138: exampleTable,
      kit,
    },
  },
  allow: [
    { id: "a113-root-line-height-s0-8", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 0.8, part: "root", property: "line-height", v138: "16.64px", kit: "14.4px" },
    { id: "a113-root-line-height-s1", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1, part: "root", property: "line-height", v138: "20.8px", kit: "18px" },
    { id: "a113-root-line-height-s1-15", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1.15, part: "root", property: "line-height", v138: "23.92px", kit: "20.7px" },
    { id: "a113-root-line-height-s1-3", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 1.3, part: "root", property: "line-height", v138: "27.04px", kit: "23.4px" },
    { id: "a113-root-line-height-s2", ruling: A113_LINE_HEIGHT, cause: A113_LINE_HEIGHT_CAUSE, removalTrigger: PERMANENT, scale: 2, part: "root", property: "line-height", v138: "41.6px", kit: "36px" },
  ],
};
