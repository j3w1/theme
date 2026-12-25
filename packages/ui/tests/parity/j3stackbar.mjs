// J3StackBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 17 draws Populated and Empty in the page's States card (#states) via state-demo.js:90:
// `{ label: "Capacity", items: i ? [] : capacity }` where capacity is Photos 48, Logs 26, Cache 16, Free 10.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-stack`;
const kit = "#parity-stack-bar";

const CAPACITY = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

export default {
  id: "j3stackbar",
  route: "/components/j3stackbar/",
  v138: { hash: "j3stackbar" },
  kit: {
    fixture: "/tests/browser/parity-status-charts.ts",
    component: "J3StackBar",
    props: { id: "parity-stack-bar", label: "Capacity" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { items: CAPACITY },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { items: [] },
    },
  },
  allow: [],
};
