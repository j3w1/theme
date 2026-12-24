// J3Chip against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 2: Default, Selected, Focus, Disabled (38%) from #states (driving live hover/focus/pressed on the
// real specimens rather than the held .hold-focus copy, per A15), plus #examples filter chips with nested J3Badge
// counts, removable chip with 7 px cross, and #example violet/bright static chips.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-chip`;
// On touch v1.38 puts a row of chips into a swipe rail, so these rows aren't always a direct child.
const countRow = "#examples .case-example .j3-cluster:not(.active-filters)";
const remRow = "#examples .case-example > .j3-cluster.active-filters";
const usageRow = "#example .usage-spec[data-example=J3Chip] .j3-cluster";

export default {
  id: "j3chip",
  route: "/components/j3chip/",
  v138: { hash: "j3chip" },
  kit: {
    fixture: "/tests/browser/parity-labels.ts",
    component: "J3Chip",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    "default-rest": { inventory: "Default", drive: "rest", v138: stateUnit(1), kit: "#pl-chip-default" },
    "default-hover": { inventory: "Default (hover)", drive: "hover", v138: stateUnit(1), kit: "#pl-chip-default" },
    "default-focus": { inventory: "Focus", drive: "focus", v138: stateUnit(1), kit: "#pl-chip-default" },
    "selected-rest": { inventory: "Selected", drive: "rest", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-hover": { inventory: "Selected (D-062 hover)", drive: "hover", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-pressed": { inventory: "Selected (D-062 pressed)", drive: "pressed", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "selected-focus": { inventory: "Selected (focus)", drive: "focus", v138: stateUnit(2), kit: "#pl-chip-selected" },
    "disabled-rest": { inventory: "Disabled (38%)", drive: "rest", v138: stateUnit(4), kit: "#pl-chip-disabled" },
    "disabled-hover": { inventory: "Disabled (38%) under pointer", drive: "hover", v138: stateUnit(4), kit: "#pl-chip-disabled" },
    "count-selected": { inventory: "Filter chip with count (selected)", drive: "rest", v138: `${countRow} > .j3-chip:nth-child(1)`, kit: "#pl-chip-count-on" },
    "count-unselected": { inventory: "Filter chip with count (unselected)", drive: "rest", v138: `${countRow} > .j3-chip:nth-child(2)`, kit: "#pl-chip-count-off" },
    removable: { inventory: "Removable chip", drive: "rest", v138: `${remRow} > .j3-chip:nth-child(1)`, kit: "#pl-chip-removable" },
    violet: { inventory: "Static chip (violet tone)", drive: "rest", v138: `${usageRow} > .j3-chip.violet`, kit: "#pl-chip-violet" },
    bright: { inventory: "Static chip (bright tone)", drive: "rest", v138: `${usageRow} > .j3-chip.bright`, kit: "#pl-chip-bright" },
  },
  allow: [],
};
