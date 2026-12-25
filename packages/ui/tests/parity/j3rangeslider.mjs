// J3RangeSlider against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 24 draws Disabled in the States card ("Reply delay", [30, 70], unit "s", disabled) and an active live
// interval in Usage ("Reply delay (s)", [20, 45]). Ruling A15: real rest and Tab focus are driven on the live Usage
// specimen, and Disabled is compared at rest in the States card. A73.3: kit.width "container" mirrors each parent cell
// so narrow widths and scale 2 wrap identically; per-state props and the id hook stay within the declared contract (#267).
const usage = "#example .usage-spec > .j3-range.dual";
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-range.dual`;
const kit = '[data-j3-cmp="J3RangeSlider"]:has(#parity-rangeslider)';

export default {
  id: "j3rangeslider",
  route: "/components/j3rangeslider/",
  v138: { hash: "j3rangeslider" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3RangeSlider",
    props: { id: "parity-rangeslider", modelValue: [20, 45] },
    copy: { label: { part: "label", text: true } },
    width: "container",
  },
  parts: {
    root: ":scope",
    label: ":scope > span:first-child",
    track: ":scope > div",
    fill: ":scope > div > i",
    minThumb: ":scope > div > button:nth-of-type(1)",
    maxThumb: ":scope > div > button:nth-of-type(2)",
    output: ":scope > output",
  },
  states: {
    default: { inventory: "Rest (usage specimen)", drive: "rest", v138: usage, kit },
    focus: { inventory: "Focus (lower handle, usage specimen)", drive: "focus", target: "minThumb", v138: usage, kit },
    disabled: {
      inventory: "Disabled",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { modelValue: [30, 70], unit: "s", disabled: true },
    },
  },
  allow: [],
};
