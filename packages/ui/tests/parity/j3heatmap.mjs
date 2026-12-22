import { operationsErrorHeights } from "./tools/operations-error.mjs";
import { operationsLoading } from "./tools/operations-loading.mjs";

// J3Heatmap against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 18 draws the populated live specimen in #example (.usage-spec[data-example="J3Heatmap"] > .j3-plot)
// via catalog.js:178 and visual-samples.js:18-21, plus Loading, Empty, and Error in #states via state-names.js:152-154.
const unit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-heatmap";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ACTIVITY = Array.from({ length: 7 * 24 }, (_, i) => ({
  label: `${DAYS[i % 7]} ${String(Math.floor(i / 7)).padStart(2, "0")}:00`,
  value: Math.round(
    (i % 7 < 5 ? 28 : 9) *
      Math.max(0.08, Math.sin(((Math.floor(i / 7) - 6) * Math.PI) / 15)) *
      (0.35 + ((i * 13) % 23) / 30),
  ),
}));

export default {
  id: "j3heatmap",
  route: "/components/j3heatmap/",
  v138: { hash: "j3heatmap" },
  kit: {
    fixture: "/tests/browser/parity-operations-charts.ts",
    component: "J3Heatmap",
    props: { id: "parity-heatmap" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: '#example .usage-spec[data-example="J3Heatmap"] > .j3-plot',
      kit,
      props: { label: "Deploys by hour", items: ACTIVITY, columns: 24 },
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
