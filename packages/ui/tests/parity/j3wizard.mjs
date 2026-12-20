// C1 row 28, the three real #j3wizard States specimens. P5 gives the kit the same parent content width and
// the step and busy props from each specimen. No held states. The arc only exists while busy, so the crop
// compares its paint and wizard.spec.mjs measures the SVG. A14 and A18 B2 are covered by real input there.
// A63(b) covers only Back's line height. A58.2 accounts for one extra 8 px gap at scale 1 and two at scale 2.
// The tool measures the list and frame heights, not row-gap. At scale 0.8 the steps fit on one row.
const back = "Analyst A63(b), permanent value-only allowance provided Back changes 0 pixels. At scale 1 J3Button tertiary uses a 22 px line height and v1.38 ghost inherits 18 px. Both stay 24 px tall at every scale.";
const rows = "Analyst A58.2, permanent. Keep the component's 8 px row gap (html:1899). The docs prose sets row-gap: 0 (html:6533).";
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
  allow: [
    { ruling: back, scale: 0.8, part: "back", property: "line-height", v138: "14.4px", kit: "17.6px" },
    { ruling: back, scale: 1, part: "back", property: "line-height", v138: "18px", kit: "22px" },
    { ruling: back, scale: 2, part: "back", property: "line-height", v138: "36px", kit: "44px" },
    { ruling: rows, scale: 1, part: "steps", property: "height", v138: 57, kit: 65 },
    { ruling: rows, scale: 1, part: "root", property: "height", v138: 124, kit: 132 },
    { ruling: rows, scale: 2, part: "steps", property: "height", v138: 129, kit: 145 },
    { ruling: rows, scale: 2, part: "root", property: "height", v138: 196, kit: 212 },
  ],
};
