// J3Fieldset against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 27 draws Enabled and Disabled (38%) in the page's States card, each a fieldset around one checked
// J3Checkbox ("Deploy docs"). Ruling A15: rules scoped to docs-page containers never define the component; each
// specimen is compared at rest. The kit side is the same: tests/browser/parity-fieldset.ts puts a checked J3Checkbox
// labelled with the specimen's row text in the kit J3Fieldset, which disables it with the fieldset.
// What the v5 tool cannot express yet (issue #219, Dec 19): the specimens stretch to the .state-render cell (349 to
// 362 px) while the v5 fixture holder sizes the kit to its content; kit.width "container" gives the kit holder that
// width once P5 #214 lands. The parts' values are compared now. No difference is allow-listed.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-fieldset`;
const kit = "#parity-fieldset";

export default {
  id: "j3fieldset",
  route: "/components/j3fieldset/",
  v138: { hash: "j3fieldset" },
  kit: {
    fixture: "/tests/browser/parity-fieldset.ts",
    component: "J3Fieldset",
    props: { id: "parity-fieldset" },
    // The legend text, the native disabled attribute and the checkbox's label of each v1.38 specimen.
    copy: {
      legend: { part: "legend", text: true }, disabled: { part: "root", attribute: "disabled" }, slot: { part: "check", text: true },
    },
    // P5: the kit holder takes the width of the specimen's container, as the States card lays it out.
    width: "container",
  },
  parts: {
    root: ":scope", legend: ":scope > legend", check: ":scope > div", control: ":scope > div > button",
    box: ":scope > div > button > span:first-child",
  },
  states: {
    enabled: { inventory: "Enabled", drive: "rest", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(2), kit },
  },
  allow: [],
};
