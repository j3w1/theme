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
  allow: [
    {
      id: "a79-range-chevron-aa-dpr1-s2",
      ruling: "Analyst A79 (A61.1/A67/A77): exact per-capture pins for 3 range dpr=1 s=2 captures where 3 interior AA pixels on each identical 8x5 chevron stroke differ at trigger half-pixel y=496.5 with equal values and rects",
      cause: "Skia antialiasing of an identical SVG at integer DPR",
      removalTrigger: "permanent",
      state: "range",
      dpr: 1,
      scale: 2,
      touch: false,
      count: 3,
      pixels: {
        "w1440-dpr1-s2": {
          v138Size: "742x130",
          kitSize: "742x130",
          changed: 6,
          maxChannelDelta: 6,
          v138Sha256: "368359b2ebfb5403d796844f6da2df503b812497964546e3cccb84f0ddab109a",
          kitSha256: "bf9758ff97372d258e2ac983989e61198b5e031fca461c9045e25b421a75951b",
        },
        "w1280-dpr1-s2": {
          v138Size: "742x130",
          kitSize: "742x130",
          changed: 6,
          maxChannelDelta: 6,
          v138Sha256: "294c5a245662b2b76fc61c1a101e2214cc1638af948770fb1a1ad85394a24f72",
          kitSha256: "7ac8d95ff4498a05f7304fda874558f98bf9a058e2b4a4726974691d4fcf0fec",
        },
        "w1024-dpr1-s2": {
          v138Size: "722x130",
          kitSize: "722x130",
          changed: 6,
          maxChannelDelta: 6,
          v138Sha256: "5d535206dd5f19f12c7f98b47297d1b433e6fcff74c5ab660b8b06d9413d4b41",
          kitSha256: "d277321f6944b112a788ab8ca15ac2c3399cd2ad4b4ae8c09281d8e4cbc881bd",
        },
      },
    },
  ],
};
