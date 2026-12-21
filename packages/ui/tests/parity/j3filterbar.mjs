// J3FilterBar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 14 draws one default state in #states via Usage.vue + catalog.js:93.
// Clear reuses J3Button tertiary without outside restyling (A63(b) / A113).
const PERMANENT = "permanent";
const A63B_RULING = "Analyst A63(b) / A113, permanent. J3Button tertiary keeps its 22 px line-height at scale 1 (17.6 / 25.3 / 28.6 / 44 px across scales) without outside restyling (A86.2 / A87.1) while v1.38 ghost Clear inherits body 18 px (14.4 / 20.7 / 23.4 / 36 px); both stay 24 px tall at every scale.";
const A63B_CAUSE = "J3Button tertiary keeps its 22 px line-height at scale 1 while v1.38 ghost Clear inherits body 18 px (A63(b) / A113).";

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
  allow: [
    { id: "a63b-clear-line-height-s0-8", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 0.8, part: "clear", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { id: "a63b-clear-line-height-s1", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1, part: "clear", property: "line-height", v138: "18px", kit: "22px" },
    { id: "a63b-clear-line-height-s1-15", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1.15, part: "clear", property: "line-height", v138: "20.7px", kit: "25.3px" },
    { id: "a63b-clear-line-height-s1-3", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 1.3, part: "clear", property: "line-height", v138: "23.4px", kit: "28.6px" },
    { id: "a63b-clear-line-height-s2", ruling: A63B_RULING, cause: A63B_CAUSE, removalTrigger: PERMANENT, scale: 2, part: "clear", property: "line-height", v138: "36px", kit: "44px" },
  ],
};
