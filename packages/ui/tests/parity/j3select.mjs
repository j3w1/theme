// C1 row 18. The states use original-controls.js's editor choices and state-demo.js's error.
// The error line only exists in the invalid crop. Its colour and accessible description are checked in select.spec.mjs.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-choice`;
const kit = ".j3-select:has(#parity-select)";
const hoverFill = {
  ruling: "A70.1 field hover brightens the border only",
  cause: "The v1.38 picker inherits a row hover fill. The select keeps its canvas fill and the same active border.",
  removalTrigger: "permanent",
};

export default {
  id: "j3select",
  route: "/components/j3select/",
  v138: { hash: "j3select" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Select",
    props: { id: "parity-select", options: ["1: main", "2: editor", "3: docs"], modelValue: "2: editor" },
    // A15, A73.3: the kit fills the same States cell as v1.38, so the invalid error wraps as it does there.
    width: "container",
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
    hover: { inventory: "Default under the pointer", drive: "hover", target: "trigger", v138: unit(1), kit },
    invalid: { inventory: "Invalid", drive: "rest", v138: unit(2), kit, props: { error: "Check this value." } },
    disabled: { inventory: "Disabled (38%)", drive: "rest", v138: unit(3), kit, props: { disabled: true } },
  },
  allow: [
    {
      ...hoverFill, id: "a70-1-trigger-hover-fill", state: "hover", touch: false,
      part: "trigger", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgb(0, 0, 0)",
    },
    {
      ...hoverFill, id: "a70-1-trigger-hover-fill-pixels", kind: "named",
      scope: { states: ["hover"], touch: [false] },
    },
  ],
};
