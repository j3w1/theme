// J3Fieldset against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 27 draws Enabled and Disabled (38%) in the page's States card, each a fieldset around one J3Checkbox.
// Ruling A15: rules scoped to docs-page containers never define the component; each specimen is compared at rest.
// This description cannot pass yet, for two reasons outside the fieldset's own CSS (issue #206, Dec 19 run c105): the
// kit does not ship J3Checkbox yet, so the kit slot is the row's text and the crops differ by the control (67 px tall
// against 61 px); and the specimens stretch to the .state-render cell (349 to 362 px) while the fixture holder sizes
// the kit to its content, and the tool passes no width. The root and legend values match in every capture of that
// run; no difference is allow-listed.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-fieldset`;
const kit = "#parity-fieldset";

export default {
  id: "j3fieldset",
  route: "/components/j3fieldset/",
  v138: { hash: "j3fieldset" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Fieldset",
    props: { id: "parity-fieldset" },
    // The legend text and the native disabled attribute of each v1.38 specimen.
    copy: { legend: { part: "legend", text: true }, disabled: { part: "root", attribute: "disabled" } },
    slot: "Deploy docs",
  },
  parts: { root: ":scope", legend: ":scope > legend" },
  states: {
    enabled: { inventory: "Enabled", drive: "rest", v138: unit(1), kit },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(2), kit },
  },
  allow: [],
};
