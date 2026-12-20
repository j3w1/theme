// J3Code against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 11: rest, folded (>20 lines), tabs (ComponentSample.vue on #j3code).
// Named A50 allowance (zero pixel pins): all 300 matrix captures match with valuesEqual=true and
// rectsEqual=true on root, bar, label, pre and line; 150/150 integer-DPR and 141/150 fractional-DPR
// captures have 0 changed pixels outside <pre> (the 9 remaining fractional-DPR captures are A48
// subpixel border shifts). Inside <pre>, v5 highlights lazily through Shiki (@j3w1/ui/code) on
// approved --color-v5-syntax-* roles (decision 293).
export default {
  id: "j3code",
  route: "/components/j3code/",
  v138: { hash: "j3code" },
  kit: {
    fixture: "/tests/browser/parity-code.ts",
    component: "J3Code",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    bar: ":scope > :is(.source-bar, .j3-code-bar)",
    label: ":scope > :is(.source-bar, .j3-code-bar) > :is(.code-label, .j3-code-label)",
    pre: ":scope pre",
    line: ":scope :is(.code-line, .j3-code-line):first-child",
  },
  states: {
    tabs: { inventory: "tabs", drive: "rest", v138: ".component-sample > .source:has(.code-tabs)", kit: "#pc-code-tabs" },
    rest: { inventory: "rest", drive: "rest", v138: '.component-sample > .source[data-lang="json"]', kit: "#pc-code-rest" },
    folded: { inventory: "folded (over 20 lines)", drive: "rest", v138: ".component-sample > .source.is-folded", kit: "#pc-code-folded" },
  },
  allow: [],
};
