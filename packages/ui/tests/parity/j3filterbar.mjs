// J3FilterBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 14 draws one default state in #states via Usage.vue + catalog.js:93.
const v138 = "#states .usage-spec[data-example=J3FilterBar] > .j3-filter";
const kit = "#parity-filter-bar";

export default {
  id: "j3filterbar",
  route: "/components/j3filterbar/",
  v138: { hash: "j3filterbar" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3FilterBar",
    props: {
      id: "parity-filter-bar",
      modelValue: "",
      filters: ["All", "Open", "Failed"],
      active: "All",
      label: "Find a shipment",
    },
    width: "container",
  },
  parts: {
    root: ":scope",
    control: "input",
    clear: ":scope > button",
  },
  states: {
    default: {
      inventory: "Default (empty query, All active)",
      drive: "rest",
      v138,
      kit,
    },
  },
  allow: [],
};
