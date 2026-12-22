import { operationsErrorHeights } from "./tools/operations-error.mjs";
import { operationsLoading } from "./tools/operations-loading.mjs";

// J3Gantt against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 22 draws the populated live specimen in #example (.usage-spec[data-example="J3Gantt"] > .j3-plot)
// via catalog.js:179 and visual-samples.js:4-10, plus Loading, Empty, and Error in #states via state-names.js:152-154.
const unit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-gantt";

const SCHEDULE = [
  { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
  { label: "Inspection", start: 7, end: 11, range: "Apr 8–11", progress: 1 },
  { label: "Load container", start: 10, end: 15, range: "Apr 11–15", progress: 0.6 },
  { label: "Port transfer", start: 15, end: 20, range: "Apr 16–20", progress: 0 },
  { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
];

export default {
  id: "j3gantt",
  route: "/components/j3gantt/",
  v138: { hash: "j3gantt" },
  kit: {
    fixture: "/tests/browser/parity-operations-charts.ts",
    component: "J3Gantt",
    props: { id: "parity-gantt" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: '#example .usage-spec[data-example="J3Gantt"] > .j3-plot',
      kit,
      props: { label: "April schedule", items: SCHEDULE, today: 13, max: 30 },
    },
    loading: {
      inventory: "Loading",
      drive: "rest",
      v138: unit(1, ".j3-skeleton"),
      kit,
      props: { loading: true },
    },
    empty: {
      inventory: "Empty",
      drive: "rest",
      v138: unit(2, ".j3-notice.empty"),
      kit,
      props: { items: [] },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(3, ".j3-notice.error"),
      kit,
      props: { error: "Could not load the report." },
    },
  },
  allow: [...operationsLoading, ...operationsErrorHeights],
};
