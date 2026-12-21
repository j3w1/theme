// J3Latency against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 25 has one state rendered by Usage.vue inside #states (.usage-spec[data-example=J3Latency])
// using catalog.js:104: `{ label: "Sync API", value: 148, max: 500, items: [122, 135, 181, 115, 152, 142, 148] }`.
const kit = "#parity-latency";

export default {
  id: "j3latency",
  route: "/components/j3latency/",
  v138: { hash: "j3latency" },
  kit: {
    fixture: "/tests/browser/parity-status-charts.ts",
    component: "J3Latency",
    props: {
      id: "parity-latency",
      label: "Sync API",
      value: 148,
      max: 500,
      items: [122, 135, 181, 115, 152, 142, 148],
    },
    width: "container",
  },
  parts: {
    root: ":scope",
  },
  states: {
    default: {
      inventory: "The component has one state; the examples above show it.",
      drive: "rest",
      v138: "#states .usage-spec[data-example=J3Latency] > .j3-compact",
      kit,
    },
  },
  allow: [],
};
