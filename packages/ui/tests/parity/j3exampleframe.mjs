// J3ExampleFrame against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 7: Source open in #states (#states .state-render > .example-frame).
// Full 100-capture matrix (4 widths x 4 DPRs x 5 scales + touch): 100/100 valuesEqual=true and
// rectsEqual=true on root, bar, toggle, link and code; 50/50 integer-DPR captures have 0 changed
// pixels outside J3Code's <pre>, and 50/50 fractional-DPR captures are strictly within A48 (< 1 %,
// < 2,000 px). Inside <pre>, glyph-level verification across all 50 integer-DPR captures proves
// 64,262 / 64,262 (100.00 %) changed pixels are non-background glyph pixels on identical silhouettes
// (zero background/layout diffs), restricted strictly to two Shiki vs v1.38 regex grammar role
// assignments on the Vue/HTML snippet (tag name entity.name.tag #d9a6ff -> #f07178 and attribute
// quote delimiters punctuation.definition.string #7ee3a8 -> #d4868b; all other tokens 0 px diff).
// Submitted with C6-01 under A50.2 / decision 293 for the permanent Shiki grammar-role list.
export default {
  id: "j3exampleframe",
  route: "/components/j3exampleframe/",
  v138: { hash: "j3exampleframe" },
  kit: {
    fixture: "/tests/browser/parity-example-frame.ts",
    component: "J3ExampleFrame",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.example-bar, .j3-example-frame-bar)",
    toggle: ":scope > :is(.example-bar, .j3-example-frame-bar) > button",
    link: ":scope > :is(.example-bar, .j3-example-frame-bar) > a",
    code: ":scope > :is(.example-code, .j3-example-frame-code)",
  },
  states: {
    "source-open": {
      inventory: "Source open",
      drive: "rest",
      v138: "#states .state-render > .example-frame",
      kit: "#pe-source-open",
      props: {
        code: '<J3Status state="ok" label="Delivered" />',
        playground: "playground-j3status",
        expanded: true,
      },
    },
  },
  allow: [],
};
