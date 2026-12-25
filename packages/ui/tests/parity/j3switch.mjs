// J3Switch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 16 draws On, Off, Disabled (38%) and Busy in the page's States card. Ruling A15: rules scoped to
// docs-page containers never define the component; each specimen is compared at rest, and hover, press and focus are
// driven by real input on the Off specimen. The parts are the root button, the track, the thumb and the label.
// P5 (#214) supplies the per-state props (on, busy).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .toggle`;
const kit = "#parity-switch";

export default {
  id: "j3switch",
  route: "/components/j3switch/",
  v138: { hash: "j3switch" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Switch",
    props: { id: "parity-switch" },
    // The label and the native disabled attribute of each v1.38 specimen.
    copy: { label: { part: "label", text: true }, disabled: { part: "root", attribute: "disabled" } },
  },
  parts: { root: ":scope", track: ":scope > span:first-child", thumb: ":scope > span > i", label: ":scope > span:last-child" },
  states: {
    on: { inventory: "On", drive: "rest", v138: unit(1), kit, props: { modelValue: true } },
    off: { inventory: "Off", drive: "rest", v138: unit(2), kit },
    hover: { inventory: "Off, under the pointer", drive: "hover", v138: unit(2), kit },
    pressed: { inventory: "Off, pressed", drive: "pressed", v138: unit(2), kit },
    focus: { inventory: "Off, keyboard focus", drive: "focus", v138: unit(2), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { modelValue: true } },
    busy: { inventory: "Busy", drive: "rest", v138: unit(4), kit, props: { modelValue: true, loading: true } },
  },
  allow: [],
};
