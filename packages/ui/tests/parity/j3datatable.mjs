// J3DataTable against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Compares the pure-prop J3DataTable in #examples (Examples.vue:291, "Shipping queue", stack: true, 3 rows) at rest.
// Analyst A113 / A114 confirms component-scoped 12 / 18 px table typography (html:794, D-061), J3Button bright sort
// header labels, and permanent value-only .j3-prose root line-height allowances (A50.1 / A53 / A82). Live row hover
// (#0d0707 fill + heading text on cells, plus A31 disabled no-hover) is verified directly in
// packages/ui/tests/browser/tables.spec.mjs (A114: v1.38 html:3340/3665 specificity reset shadowed live hover on
// #examples, so v1.38 only showed hover via #states .held-row-hover at html:6167).
const PERMANENT = "permanent";
const A113_LINE_HEIGHT = "Analyst A113 (A50.1 / A53 / A82): v1.38 wraps #examples .table-refresh > .j3-data-table inside .j3-prose, leaking 1.6 prose line-height (20.8 px at s1) onto .j3-data-table while the standalone kit uses body line-height (18 px at s1); inner table, cells and pixels match at 0 changed px.";
const A113_LINE_HEIGHT_CAUSE = "A113/A50.1: v1.38 .j3-prose leaks 1.6 line-height into .j3-data-table (docs page context, not component).";

const v138 = "#examples .table-refresh > .j3-data-table";
const kit = "#parity-data-table";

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
  id: "j3datatable",
  route: "/components/j3datatable/",
  v138: { hash: "j3datatable" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3DataTable",
    props: {
      id: "parity-data-table",
      stack: true,
      label: "Shipping queue",
      columns,
      rows,
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    firstRow: "table tbody:first-of-type > tr:first-child",
    firstCell: "table tbody:first-of-type > tr:first-child > td:first-child",
  },
  states: {
    rest: {
      inventory: "Clickable rows (rest; live hover verified by spec per A114)",
      drive: "rest",
      v138,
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
