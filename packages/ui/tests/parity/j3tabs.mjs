// J3Tabs against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 13 draws, in the page's States card: Active & idle and Disabled tab (38%), each Views:
// Overview (selected) and Review (idle or disabled). Hover on the idle Review tab and keyboard focus on the
// active Overview tab are driven by real input on the Active & idle specimen. The parts are the tablist root,
// both tabs and the 2 px sliding ink underline.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render .j3-tab-strip`;
const kit = "#parity-tabs";
const tab = n => `[role="tablist"] > button[role="tab"]:nth-of-type(${n})`;

export default {
  id: "j3tabs",
  route: "/components/j3tabs/",
  v138: { hash: "j3tabs" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Tabs",
    props: { id: "parity-tabs", items: ["Overview", "Review"], modelValue: "Overview" },
    copy: { label: { part: "tablist", attribute: "aria-label" } },
  },
  parts: {
    root: ":scope",
    tablist: '[role="tablist"]',
    first: tab(1),
    second: tab(2),
    ink: '[role="tablist"] > span',
  },
  states: {
    "active-idle": { inventory: "Active & idle", drive: "rest", v138: unit(1), kit },
    hover: { inventory: "Hover on an idle tab (Active & idle specimen)", drive: "hover", target: "second", v138: unit(1), kit },
    focus: { inventory: "Focus (Active & idle specimen)", drive: "focus", target: "first", v138: unit(1), kit },
    "disabled-tab": {
      inventory: "Disabled tab (38%)",
      drive: "rest",
      v138: unit(2),
      kit,
      props: { items: ["Overview", { label: "Review", disabled: true }] },
    },
  },
  allow: [],
};
