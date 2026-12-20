// J3Switch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 16 draws On, Off, Disabled (38%) and Busy in the page's States card. Ruling A15: rules scoped to
// docs-page containers never define the component; each specimen is compared at rest, and hover, press and focus are
// driven by real input on the Off specimen. The parts are the root button, the track, the thumb and the label.
// What the v5 tool cannot express yet (issue #219, Dec 19): the per-state props below (on, busy) come with P5 #214.
// Until then On, Disabled and Busy render off and idle on the kit side and differ; Off, Hover, Pressed and Focus are
// expressible now. Once P5 lands, Busy still differs by design: v1.38 rings the busy thumb in #2a1414 (html:1041),
// which has no v5 role; the kit draws it in v5 track #241414 and the difference is reported for a ruling, not
// allow-listed. No difference is allow-listed.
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
