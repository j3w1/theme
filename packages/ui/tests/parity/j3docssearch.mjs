// J3DocsSearch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 3: No entries in #states (#states .state-render .btn.find).
export default {
  id: "j3docssearch",
  route: "/components/j3docssearch/",
  v138: { hash: "j3docssearch" },
  kit: {
    fixture: "/tests/browser/parity-docs-nav.ts",
    component: "J3DocsSearch",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    icon: "svg",
    kbd: "kbd",
  },
  states: {
    "no-entries": {
      inventory: "No entries",
      drive: "rest",
      v138: "#states .state-render .btn.find",
      kit: "#pd-docs-search > .j3-docs-search-trigger",
      props: {
        items: [],
        title: "Search a new workspace",
      },
    },
  },
  allow: [],
};
