import { operationsErrorHeights } from "./tools/operations-error.mjs";
import { operationsLoading } from "./tools/operations-loading.mjs";

// J3Funnel against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 19 draws the populated live specimen in #example (.usage-spec[data-example="J3Funnel"] > .j3-plot)
// via catalog.js:177 and visual-samples.js:1-3, plus Loading, Empty, and Error in #states via state-names.js:152-154.
const unit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-funnel";

const CARGO = [
  { label: "Quoted", value: 240 },
  { label: "Confirmed", value: 186 },
  { label: "Packed", value: 143 },
  { label: "In transit", value: 102 },
  { label: "Delivered", value: 84 },
];

export default {
  id: "j3funnel",
  route: "/components/j3funnel/",
  v138: { hash: "j3funnel" },
  kit: {
    fixture: "/tests/browser/parity-operations-charts.ts",
    component: "J3Funnel",
    props: { id: "parity-funnel" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: '#example .usage-spec[data-example="J3Funnel"] > .j3-plot',
      kit,
      props: { label: "Order pipeline", items: CARGO },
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
