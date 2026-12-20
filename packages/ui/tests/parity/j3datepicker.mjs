// J3DatePicker against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 20: live #states specimen ("a date chosen" -> Release date 2026-12-12, driven across
// chosen, hover, focus on input, and trigger-focus on the calendar button) and #examples live specimens
// (empty All dates, with-time Release window + 08:30 companion J3TimePicker, explicit placeholder Ship by).
// Ruling A15: containerLayout mirrors .state-render's justify-self: start vs .case-example's 1fr stretch.
const stateSpecimen = "#states .state-render > .j3-date";
const exampleSpecimen = (n) => `#examples .case-example > .j3-date:nth-of-type(${n})`;
const kit = '#parity-at > [data-j3-cmp="J3DatePicker"]';

export default {
  id: "j3datepicker",
  route: "/components/j3datepicker/",
  v138: { hash: "j3datepicker" },
  kit: {
    fixture: "/tests/browser/parity-date-picker.ts",
    component: "J3DatePicker",
    width: "container",
    props: { label: "Release date", modelValue: "2026-12-12" },
  },
  parts: {
    root: ":scope",
    field: ":scope > .field, :scope > .j3-text-field",
    label: ":scope > .field > label, :scope > .j3-text-field > .j3-text-field-label",
    box: ":scope > .field > .input-box, :scope > .j3-text-field > .j3-text-field-box",
    control: ":scope > .field > .input-box > input, :scope > .j3-text-field > .j3-text-field-box > .j3-text-field-input",
    trigger: ":scope button.j3-date-end, :scope button.j3-date-picker-trigger",
    chevron: ":scope button.j3-date-end svg, :scope button.j3-date-picker-trigger svg",
  },
  states: {
    chosen: {
      inventory: "States: a date chosen",
      drive: "rest",
      v138: stateSpecimen,
      kit,
      props: { containerLayout: "start" },
    },
    hover: {
      inventory: "Hover (States: a date chosen box)",
      drive: "hover",
      target: "box",
      v138: stateSpecimen,
      kit,
      props: { containerLayout: "start" },
    },
    focus: {
      inventory: "Focus (States: a date chosen input)",
      drive: "focus",
      target: "control",
      v138: stateSpecimen,
      kit,
      props: { containerLayout: "start" },
    },
    "trigger-focus": {
      inventory: "Focus (States: a date chosen calendar trigger)",
      drive: "focus",
      target: "trigger",
      v138: stateSpecimen,
      kit,
      props: { containerLayout: "start" },
    },
    empty: {
      inventory: "Examples: Empty (All dates)",
      drive: "rest",
      v138: exampleSpecimen(1),
      kit,
      props: { label: "All dates", modelValue: "" },
    },
    "with-time": {
      inventory: "Examples: With limits (Release window + time 08:30)",
      drive: "rest",
      v138: exampleSpecimen(2),
      kit,
      props: {
        label: "Release window",
        modelValue: "2026-12-10",
        min: "2026-12-01",
        max: "2026-12-31",
        time: "08:30",
      },
    },
    placeholder: {
      inventory: "Examples: Explicit placeholder (Ship by)",
      drive: "rest",
      v138: exampleSpecimen(3),
      kit,
      props: { label: "Ship by", placeholder: "Pick a ship date", modelValue: "" },
    },
  },
  allow: [],
};
