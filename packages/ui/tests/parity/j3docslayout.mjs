// J3DocsLayout against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 1: Reading area in #states.
export default {
  id: "j3docslayout",
  route: "/components/j3docslayout/",
  v138: { hash: "j3docslayout" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3DocsLayout",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    nav: ":scope > aside",
    content: ":scope > .j3-prose",
  },
  states: {
    "reading-area": {
      inventory: "Reading area",
      drive: "rest",
      v138: "#states .state-render > .j3-doc-layout",
      kit: "#pk-docs-layout",
      props: {
        wide: true,
      },
    },
  },
  allow: [],
};
