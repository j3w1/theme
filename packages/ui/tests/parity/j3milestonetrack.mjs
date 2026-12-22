import { operationsErrorHeights } from "./tools/operations-error.mjs";
import { operationsLoading } from "./tools/operations-loading.mjs";

// J3MilestoneTrack against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 23 draws the populated live specimen in #example (.usage-spec[data-example="J3MilestoneTrack"] > .j3-plot)
// via catalog.js:180 and visual-samples.js:11-17, plus Loading, Empty, and Error in #states via state-names.js:152-154.
const unit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-milestone-track";

const STOPS = [
  { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
  { label: "Port arrival", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
  { label: "Vessel departure", planned: "Apr 7", actual: "Apr 7", state: "ok" },
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];

export default {
  id: "j3milestonetrack",
  route: "/components/j3milestonetrack/",
  v138: { hash: "j3milestonetrack" },
  kit: {
    fixture: "/tests/browser/parity-operations-charts.ts",
    component: "J3MilestoneTrack",
    props: { id: "parity-milestone-track" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: '#example .usage-spec[data-example="J3MilestoneTrack"] > .j3-plot',
      kit,
      props: { label: "Container route", items: STOPS },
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
