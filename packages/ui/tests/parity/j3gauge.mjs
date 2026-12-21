// J3Gauge against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 24 draws four states in #states via state-names.js:139-142:
//   1. Under pace (48%, marker 70 "Limit")
//   2. At pace (71%, marker 71 "Now · day 5 of 7")
//   3. Ahead of pace · gold ⚠ (73%, marker 71, paceWarning "At this pace it runs out Wed 22:00")
//   4. 100% · danger ✕ (100%, marker 85)
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-gauge`;
const kit = "#parity-gauge";

export default {
  id: "j3gauge",
  route: "/components/j3gauge/",
  v138: { hash: "j3gauge" },
  kit: {
    fixture: "/tests/browser/parity-status-charts.ts",
    component: "J3Gauge",
    props: { id: "parity-gauge", max: 100 },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    "under-pace": {
      inventory: "Under pace",
      drive: "rest",
      v138: unit(1),
      kit,
      props: {
        label: "Disk storage",
        caption: "Resets monthly",
        value: 48,
        marker: 70,
        markerLabel: "Limit",
      },
    },
    "at-pace": {
      inventory: "At pace",
      drive: "rest",
      v138: unit(2),
      kit,
      props: {
        label: "Worker quota",
        caption: "Resets Thu 04:00",
        value: 71,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
      },
    },
    "ahead-of-pace": {
      inventory: "Ahead of pace · gold ⚠",
      drive: "rest",
      v138: unit(3),
      kit,
      props: {
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      },
    },
    "full-danger": {
      inventory: "100% · danger ✕",
      drive: "rest",
      v138: unit(4),
      kit,
      props: {
        label: "Export cap",
        caption: "Limit reached",
        value: 100,
        marker: 85,
      },
    },
  },
  allow: [],
};
