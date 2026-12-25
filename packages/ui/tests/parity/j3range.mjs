// J3Range against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 23 draws Default, Focus (held copy) and Disabled (38%) in the States card: "Preview volume", 0 to 100
// at 40. Ruling A15: held copies (.hold-focus) are never compared, so Focus is driven by real Tab onto the Default
// specimen's slider handle. A73.3: kit.width "container" mirrors the parent cell so narrow widths and scale 2 wrap
// identically; per-state props and the id hook stay within the declared contract (#267).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-range`;
const kit = '[data-j3-cmp="J3Range"]:has(#parity-range)';

export default {
  id: "j3range",
  route: "/components/j3range/",
  v138: { hash: "j3range" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Range",
    props: { id: "parity-range", modelValue: 40 },
    copy: { label: { part: "label", text: true } },
    width: "container",
  },
  parts: {
    root: ":scope",
    label: ":scope > span:first-child",
    track: ":scope > div",
    fill: ":scope > div > i",
    thumb: ":scope > div > button",
    output: ":scope > output",
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    focus: { inventory: "Focus", drive: "focus", target: "thumb", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [],
};
