// J3TimePicker against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C1 row 21: States card (Default, Invalid, Disabled 38%) and Examples (Quiet hours range
// with circular 32 px day chips & "next day", Duration select). Ruling A15: rules scoped to docs-page
// containers (.time-examples) never define the component, so rest, hover and focus are driven by real
// input on the live States: Default specimen rather than #example .time-examples. Ruling A75: the two
// #examples specimens render the matching docs-page <small> caption above the component in the kit
// fixture so both sides share the same page layout.
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .j3-time-field`;
const rangeExample = "#examples .ex-group:nth-child(1) > .j3-time-range-wrap";
const durationExample = "#examples .ex-group:nth-child(2) > .j3-time-field.is-duration";
const kit = '#parity-at > [data-j3-cmp="J3TimePicker"], #parity-at > .parity-ex-group > [data-j3-cmp="J3TimePicker"]';

export default {
  id: "j3timepicker",
  route: "/components/j3timepicker/",
  v138: { hash: "j3timepicker" },
  kit: {
    fixture: "/tests/browser/parity-time-picker.ts",
    component: "J3TimePicker",
    width: "container",
    props: { label: "Start", modelValue: "14:15", use24h: true },
  },
  parts: {
    root: ":scope",
    trigger:
      ":scope > :not(.j3-time-range-row) button.j3-time-picker-trigger, :scope > :not(.j3-time-range-row) button.j3-clock, :scope > .j3-time-range-row > div:first-of-type button.j3-time-picker-trigger, :scope > .j3-time-range-row > div:first-of-type button.j3-clock",
  },
  states: {
    rest: { inventory: "States: Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover (States: Default trigger)", drive: "hover", target: "trigger", v138: unit(1), kit },
    focus: { inventory: "Focus (States: Default trigger)", drive: "focus", target: "trigger", v138: unit(1), kit },
    invalid: {
      inventory: "States: Invalid",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { error: "Choose a time after 09:30." },
    },
    disabled: {
      inventory: "States: Disabled (38%)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { disabled: true },
    },
    range: {
      inventory: "Examples: Quiet hours (range + 32 px day chips)",
      drive: "rest",
      v138: rangeExample,
      kit,
      props: {
        exampleHeading: "Quiet hours — circular 32 px day chips & midnight range (“next day”)",
        mode: "range",
        label: "Quiet hours",
        start: "22:00",
        end: "07:00",
        days: [1, 2, 3, 4, 5],
      },
    },
    duration: {
      inventory: "Examples: Break reminder (duration)",
      drive: "rest",
      v138: durationExample,
      kit,
      props: {
        exampleHeading: "Duration select — same scrollable popup with right-end ✓",
        mode: "duration",
        label: "Break reminder",
        modelValue: "1 h",
      },
    },
  },
  allow: [],
};
