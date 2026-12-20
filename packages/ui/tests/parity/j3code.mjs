// J3Code against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 11: rest, folded (>20 lines), tabs (ComponentSample.vue on #j3code).
// Note: v1.38 uses its ember.js tokenizer while v5 highlights lazily through Shiki (@j3w1/ui/code).
const sampleBlock = (n) => `.component-sample > .source:nth-of-type(${n})`;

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
    line: ":scope :is(.code-line, .j3-code-line)",
  },
  states: {
    tabs: { inventory: "tabs", drive: "rest", v138: sampleBlock(1), kit: "#pc-code-tabs" },
    rest: { inventory: "rest", drive: "rest", v138: sampleBlock(2), kit: "#pc-code-rest" },
    folded: { inventory: "folded (over 20 lines)", drive: "rest", v138: sampleBlock(3), kit: "#pc-code-folded" },
  },
  allow: [],
};
