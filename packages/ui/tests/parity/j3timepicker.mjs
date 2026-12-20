// J3TimePicker against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 21: Default (usage specimen), States card (Default, Invalid, Disabled 38%),
// and Examples (Quiet hours range with circular 32 px day chips & "next day", Duration select).
const usage = "#example .time-examples > .j3-time-field";
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .j3-time-field`;
const rangeExample = "#examples .ex-group:nth-child(1) > .j3-time-range-wrap";
const durationExample = "#examples .ex-group:nth-child(2) > .j3-time-field.is-duration";

export default {
  id: "j3timepicker",
  route: "/components/j3timepicker/",
  v138: { hash: "j3timepicker" },
  kit: {
    fixture: "/tests/browser/parity-time-picker.ts",
    component: "J3TimePicker",
    props: {},
  },
  parts: {
    root: ":scope",
    trigger: ":scope button.j3-time-picker-trigger, :scope button.j3-clock",
  },
  states: {
    rest: { inventory: "Default (usage specimen)", drive: "rest", v138: usage, kit: "#ptp-usage" },
    hover: { inventory: "Hover (usage trigger)", drive: "hover", target: "trigger", v138: usage, kit: "#ptp-usage" },
    focus: { inventory: "Focus (usage trigger)", drive: "focus", target: "trigger", v138: usage, kit: "#ptp-usage" },
    default: { inventory: "States: Default", drive: "rest", v138: unit(1), kit: "#ptp-default" },
    invalid: { inventory: "States: Invalid", drive: "rest", v138: unit(2), kit: "#ptp-invalid" },
    disabled: { inventory: "States: Disabled (38%)", drive: "rest", v138: unit(3), kit: "#ptp-disabled" },
    range: { inventory: "Examples: Quiet hours (range + 32 px day chips)", drive: "rest", v138: rangeExample, kit: "#ptp-range" },
    duration: { inventory: "Examples: Break reminder (duration)", drive: "rest", v138: durationExample, kit: "#ptp-duration" },
  },
  allow: [],
};
