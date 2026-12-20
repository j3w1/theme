// C1 row 18. The states use original-controls.js's editor choices and state-demo.js's error.
// The error line only exists in the invalid crop. Its colour and accessible description are checked in select.spec.mjs.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-choice`;
const kit = ".j3-select:has(#parity-select)";

export default {
  id: "j3select",
  route: "/components/j3select/",
  v138: { hash: "j3select" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Select",
    props: { id: "parity-select", options: ["1: main", "2: editor", "3: docs"], modelValue: "2: editor" },
  },
  parts: {
    root: ":scope",
    trigger: ":scope button",
    content: ":scope button > span",
    value: ":scope button > span > span:first-child",
    chevron: ":scope button svg",
  },
  states: {
    default: { inventory: "Default", drive: "rest", v138: unit(1), kit },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(2), kit, props: { error: "Check this value." } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [],
};
