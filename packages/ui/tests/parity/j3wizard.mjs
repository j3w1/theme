// C1 row 28, the three real #j3wizard States specimens. P5 gives the kit the same parent content width and
// the step and busy props from each specimen. No held states. The arc only exists while busy, so the crop
// compares its paint and wizard.spec.mjs measures the SVG. A14 and A18 B2 are covered by real input there.
// A15: html:6533 removes the step list's row gap under the docs prose. Outside it html:1899 gives 8 px on
// both axes. Back is v1.38's ghost (html:281) versus J3Button tertiary. Report differences without allowances.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-wizard`;
const kit = "#parity-wizard";
export default {
  id: "j3wizard",
  route: "/components/j3wizard/",
  v138: { hash: "j3wizard" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Wizard",
    props: { id: "parity-wizard", steps: ["Prepare", "Verify", "Send"] },
    width: "container",
  },
  parts: {
    root: ":scope", steps: ":scope > ol",
    first: "ol > li:first-child", second: "ol > li:nth-child(3)", third: "ol > li:last-child",
    firstMark: "ol > li:first-child > span:first-child", secondMark: "ol > li:nth-child(3) > span:first-child",
    thirdMark: "ol > li:last-child > span:first-child", name: "ol > [aria-current] > span:nth-child(2)",
    connector: "ol > li:nth-child(2)", body: ".j3-wizard-body", actions: ".j3-wizard-actions",
    back: ".j3-wizard-actions > button:first-child", forward: ".j3-wizard-actions > button:last-child",
  },
  states: {
    first: { inventory: "Step 1 (Back disabled)", drive: "rest", v138: unit(1), kit },
    busy: { inventory: "Busy Next (12 px arc)", drive: "rest", v138: unit(2), kit, props: { modelValue: 1, busy: true } },
    final: { inventory: "Final step", drive: "rest", v138: unit(3), kit, props: { modelValue: 2 } },
  },
  allow: [],
};
