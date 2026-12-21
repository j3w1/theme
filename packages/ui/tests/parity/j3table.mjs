// J3Table against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 12 draws Static rows (no hover fill) in #states (state-demo.js:74) plus Empty and Loading
// skeleton in #examples (Examples.vue:290).
const stateUnit = "#states .state-grid > .state-unit:nth-child(1) > .state-render > .j3-table-wrap";
const emptyExample = "#examples .table-states > .j3-table-wrap:nth-child(1)";
const loadingExample = "#examples .table-states > .j3-table-skeleton";
const kit = "#parity-table";

const staticColumns = [
  { key: "id", label: "Component" },
  { key: "family", label: "Family" },
  { key: "priority", label: "Priority" },
  { key: "states", label: "States", numeric: true },
];

const staticRows = [
  { id: "tabs", family: "navigation", priority: "R1", states: 7 },
  { id: "menu", family: "navigation", priority: "R1", states: 8 },
  { id: "table", family: "display", priority: "R1", states: 8 },
  { id: "chart", family: "display", priority: "R2", states: 0 },
];

const exampleColumns = [
  { key: "label", label: "Order" },
  { key: "count", label: "Qty", numeric: true },
];

export default {
  id: "j3table",
  route: "/components/j3table/",
  v138: { hash: "j3table" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Table",
    props: { id: "parity-table" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    static: {
      inventory: "Static rows (no hover fill)",
      drive: "rest",
      v138: stateUnit,
      kit,
      props: {
        label: "Components",
        columns: staticColumns,
        rows: staticRows,
      },
    },
    empty: {
      inventory: "Empty state (#examples)",
      drive: "rest",
      v138: emptyExample,
      kit,
      props: {
        label: "Empty orders",
        columns: exampleColumns,
        rows: [],
        empty: "No rows to display.",
      },
    },
    loading: {
      inventory: "Loading skeleton (#examples)",
      drive: "rest",
      v138: loadingExample,
      kit,
      props: {
        label: "Loading orders",
        columns: exampleColumns,
        rows: [],
        loading: true,
      },
    },
  },
  allow: [],
};
