// J3ExampleFrame against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 7: Source open in #states (#states .state-render > .example-frame).
// Named A50 allowance (zero pixel pins): across the full 100-capture matrix (4 widths x 4 DPRs x 5 scales + touch),
// 100/100 captures match with valuesEqual=true and rectsEqual=true on root, bar, toggle, link and code;
// 50/50 integer-DPR captures (dpr 1 and 2) have 0 changed pixels outside J3Code's <pre>, and 50/50 fractional-DPR
// captures (dpr 1.25 and 1.5) are strictly within A48 limits (< 1 % and < 2,000 px). Inside <pre>, v5 highlights
// lazily through Shiki via @j3w1/ui/code on approved --color-v5-syntax-* roles (decision 293).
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
