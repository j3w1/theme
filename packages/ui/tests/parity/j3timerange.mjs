// J3TimeRange against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C3 row 46 draws Selected · 1M, Custom selected, and Disabled (38%) in the page's States card (#states).
// Delegates to J3Segmented; kit.width: "container" matches v1.38's wrapping width on narrow viewports and coarse-pointer
// horizontal scrolling inside J3ScrollArea. Hover and pressed drives on the chosen period verify D-062 (color.v5.on-hover
// and color.v5.on-press) against v1.38's wine-425 / wine-375 thumb fills.
const unit = (n) => `#states .state-unit:nth-child(${n}) > .state-render .segments`;
const kit = "#parity-time-range";

export default {
  id: "j3timerange",
  route: "/components/j3timerange/",
  v138: { hash: "j3timerange" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3TimeRange",
    width: "container",
    props: { id: "parity-time-range", label: "Time range" },
  },
  parts: {
    root: ":scope",
    thumb: ":scope > span",
    first: ":scope > button:nth-of-type(1)",
    chosen: ':scope > button[aria-checked="true"]',
  },
  states: {
    default: {
      inventory: "Selected · 1M",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "hover-unchosen": {
      inventory: "Hover on an unchosen period (Selected · 1M specimen)",
      drive: "hover",
      target: "first",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "hover-chosen": {
      inventory: "Hover on the chosen period (D-062, Selected · 1M specimen)",
      drive: "hover",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    "pressed-chosen": {
      inventory: "Pressed on the chosen period (D-062, Selected · 1M specimen)",
      drive: "pressed",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    focus: {
      inventory: "Focus (Selected · 1M specimen)",
      drive: "focus",
      target: "chosen",
      v138: unit(1),
      kit,
      props: { modelValue: "1M" },
    },
    custom: {
      inventory: "Custom selected",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { modelValue: "Custom" },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { modelValue: "1M", disabled: true },
    },
  },
  allow: [],
};
