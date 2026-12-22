import { operationsErrorHeights } from "./tools/operations-error.mjs";
import { operationsLoading } from "./tools/operations-loading.mjs";

// J3UptimeBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 26 draws the populated live specimen in #example (.usage-spec[data-example="J3UptimeBar"] > .j3-plot)
// via catalog.js:181 and visual-samples.js:22, plus Loading, Empty, and Error in #states via state-names.js:152-154.
const unit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;
const kit = "#parity-uptime-bar";

const HEALTH = Array.from({ length: 36 }, (_, i) => ({
  label: `Check ${i + 1}`,
  state: i === 12 ? "down" : [11, 13, 25].includes(i) ? "degraded" : "up",
  value: i === 12 ? 0 : 65 + ((i * 43) % 38),
}));

export default {
  id: "j3uptimebar",
  route: "/components/j3uptimebar/",
  v138: { hash: "j3uptimebar" },
  kit: {
    fixture: "/tests/browser/parity-operations-charts.ts",
    component: "J3UptimeBar",
    props: { id: "parity-uptime-bar" },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    populated: {
      inventory: "Populated",
      drive: "rest",
      v138: '#example .usage-spec[data-example="J3UptimeBar"] > .j3-plot',
      kit,
      props: { label: "Dispatch API · last 36 checks", items: HEALTH },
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
