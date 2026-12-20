// J3SearchField against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 11 draws Empty, With query, Loading and Disabled (38%) in the page's States card: "Search tokens" with
// placeholder "Find a token", empty or "red". Ruling A73.3: kit.width "container" gives the kit holder each
// .state-render cell's content width. Per-state props (#214) cover Empty (rest, hover, focus on control), With query
// (rest, hover), Loading, and Disabled (rest and hover for A18 B2).
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .field.search`;
const kit = '[data-j3-cmp="J3SearchField"]:has(#parity-search-field)';

export default {
  id: "j3searchfield",
  route: "/components/j3searchfield/",
  v138: { hash: "j3searchfield" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3SearchField",
    props: { id: "parity-search-field", label: "Search tokens", placeholder: "Find a token", modelValue: "" },
    width: "container",
  },
  parts: { root: ":scope", label: ":scope > label", box: ":scope > div", lens: ":scope > div > :first-child", control: ":scope > div > input" },
  states: {
    empty: { inventory: "Empty", drive: "rest", v138: unit(1), kit },
    "empty-hover": { inventory: "Empty", drive: "hover", v138: unit(1), kit },
    "empty-focus": { inventory: "Empty", drive: "focus", target: "control", v138: unit(1), kit },
    query: { inventory: "With query", drive: "rest", v138: unit(2), kit, props: { modelValue: "red" } },
    "query-hover": { inventory: "With query", drive: "hover", v138: unit(2), kit, props: { modelValue: "red" } },
    loading: { inventory: "Loading", drive: "rest", v138: unit(3), kit, props: { modelValue: "red", loading: true } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(4), kit, props: { modelValue: "red", disabled: true } },
    "disabled-hover": { inventory: "Disabled (38%)", drive: "hover", v138: unit(4), kit, props: { modelValue: "red", disabled: true } },
  },
  // Each expected difference names its ruling and pins exactly what it rules on (docs/ci.md#v138-parity-tool); an
  // entry that matches nothing fails the run.
  allow: [],
};
