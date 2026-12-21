// J3Toolbar against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 16 draws, in the page's States card (state-demo.js:61):
// 1. Default: .toolbar-line holding J3Toolbar({ label: 'Layout', items: ['List', 'Grid'], modelValue: 'List' }) + J3Button('Save')
// 2. Busy action (0 px shift): .toolbar-line holding the same J3Toolbar + J3Button('Save', { loading: true })
// Hover and keyboard focus are driven on the live J3Toolbar specimen in unit 1.
const bar = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .toolbar-line > .j3-row.toolbar`;
const line = (n) => `#states .state-unit:nth-child(${n}) > .state-render > .toolbar-line`;
const kitBar = "#parity-toolbar";
const kitLine = "#parity-toolbar-line";

export default {
  id: "j3toolbar",
  route: "/components/j3toolbar/",
  v138: { hash: "j3toolbar" },
  kit: {
    fixture: "/tests/browser/parity-pagination-toolbar.ts",
    component: "J3Toolbar",
    props: { label: "Layout", items: ["List", "Grid"], modelValue: "List" },
  },
  parts: {
    root: ":scope",
    first: ":scope > button:first-child",
    second: ":scope > button:nth-child(2)",
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: bar(1), kit: kitBar },
    "hover-unselected": { inventory: "Default (hover unselected tool)", drive: "hover", target: "second", v138: bar(1), kit: kitBar },
    focus: { inventory: "Default (inset focus ring)", drive: "focus", target: "first", v138: bar(1), kit: kitBar },
    "busy-line": {
      inventory: "Busy action (0 px shift)",
      drive: "rest",
      v138: line(2),
      kit: kitLine,
      props: { label: "Layout", items: ["List", "Grid"], modelValue: "List", toolbarLine: true, saveBusy: true },
      parts: { root: ":scope" },
    },
  },
  allow: [],
};
