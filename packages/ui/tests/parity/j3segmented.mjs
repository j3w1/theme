// J3Segmented against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 17 draws, in the page's States card: Default, Disabled option (38%) and Disabled group, each View: All
// chosen, New, Changed. Ruling A15: rules scoped to docs-page containers never define the component; the card's
// specimens are compared at rest, and hover, press and focus are driven by real input on the Default specimen (the
// pointer at the root's centre rests on New, an unchosen segment). On a coarse pointer both sides scroll the intact
// group sideways in a scroll area, so the selectors find the group inside it too. The parts are the root, the thumb and
// the three segments with their text; the dividers are pseudo-elements, which the crop covers.
// What the v5 tool cannot express yet (issue #225, Dec 19): the Disabled option state's own items and the focus drive's
// target segment come with P5 #214. Until then Disabled option renders Changed enabled on the kit side and differs, and
// Focus cannot reach :focus-visible from the root, which takes no focus; Default, Hover, Pressed and Disabled group
// (its disabled copied from v1.38) are expressible now. No difference is allow-listed.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render .segments`;
const kit = "#parity-segmented";
const segment = n => `:scope > button:nth-of-type(${n})`;

export default {
  id: "j3segmented",
  route: "/components/j3segmented/",
  v138: { hash: "j3segmented" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Segmented",
    width: "container",
    props: { id: "parity-segmented", items: ["All", "New", "Changed"], modelValue: "All" },
    // The group's name and the disabled group of each v1.38 specimen.
    copy: { label: { part: "root", attribute: "aria-label" }, disabled: { part: "first", attribute: "disabled" } },
  },
  parts: {
    root: ":scope",
    thumb: ":scope > span",
    first: segment(1),
    firstText: `${segment(1)} > span > span`,
    second: segment(2),
    secondText: `${segment(2)} > span > span`,
    third: segment(3),
    thirdText: `${segment(3)} > span > span`,
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover on an unchosen segment (Default specimen)", drive: "hover", v138: unit(1), kit },
    pressed: { inventory: "Pressed on an unchosen segment (Default specimen)", drive: "pressed", v138: unit(1), kit },
    // P5: Tab focuses the chosen segment, so the drive targets that part; the v5 tool focuses the root and cannot.
    focus: { inventory: "Focus (Default specimen)", drive: "focus", target: "first", v138: unit(1), kit },
    "disabled-option": {
      inventory: "Disabled option (38%)", drive: "rest", v138: unit(2), kit,
      props: { items: ["All", "New", { label: "Changed", disabled: true }] },
    },
    "disabled-group": { inventory: "Disabled group", drive: "rest", v138: unit(3), kit },
  },
  allow: [],
};
