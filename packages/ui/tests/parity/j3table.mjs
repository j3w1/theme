// J3Table against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Analyst A113 / A114 (A15): compares both un-hugged full-width #example .table-sample specimens from
// ComponentSample.vue ("Today's pickups" 4-row hairline table and "Weekly dispatches" 8-row zebra table) through
// parity-table.ts (rendering J3Status size="sm" in the state #cell slot). #states .hug-table (html:6168) and
// #examples .table-states (html:6123, Examples.vue:290, 240 px CSS Grid) are docs-page layout (not comparable: docs
// grid, A15; tracked in #451); empty and loading computed values are verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A47.2 / A53 route).
const PERMANENT = "permanent";
const A113_LINE_HEIGHT = "Analyst A113 (A50.1 / A53 / A82): v1.38 wraps #example .table-sample > .j3-table-wrap inside .j3-prose, leaking 1.6 prose line-height (20.8 px at s1) onto .j3-table-wrap while the standalone kit uses body line-height (18 px at s1); inner table and pixels match at 0 changed px.";
const A113_LINE_HEIGHT_CAUSE = "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-table-wrap (docs page context, not component).";

const sample1 = "#example .table-sample:nth-of-type(1) > .j3-table-wrap";
const sample2 = "#example .table-sample:nth-of-type(2) > .j3-table-wrap";
const kit = "#parity-table";

const columns = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];

const rows = [
  { id: "R14", city: "Arequipa", boxes: 18, state: "working" },
  { id: "R15", city: "Lima", boxes: 6, state: "review" },
  { id: "R16", city: "Cusco", boxes: 25, state: "failed" },
  { id: "R17", city: "Piura", boxes: 12, state: "ok" },
  { id: "R18", city: "Tacna", boxes: 4, state: "queued" },
  { id: "R19", city: "Iquitos", boxes: 16, state: "idle" },
  { id: "R20", city: "Trujillo", boxes: 9, state: "working" },
  { id: "R21", city: "Chiclayo", boxes: 21, state: "ok" },
];

export default {
  id: "j3table",
  route: "/components/j3table/",
  v138: { hash: "j3table" },
  kit: {
    fixture: "/tests/browser/parity-table.ts",
    component: "J3Table",
    props: {
      id: "parity-table",
      columns,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    table: "table",
    firstRow: "table tbody:first-of-type > tr:first-child",
  },
  states: {
    "static-4": {
      inventory: "Static rows (4 rows, hairline dividers, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample1,
      kit,
      props: {
        label: "Today",
        rows: rows.slice(0, 4),
      },
    },
    "zebra-8": {
      inventory: "Static rows (8 rows, zebra stripes from 6 rows, un-hugged #example per A113 / A114)",
      drive: "rest",
      v138: sample2,
      kit,
      props: {
        label: "This week",
        rows,
      },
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
