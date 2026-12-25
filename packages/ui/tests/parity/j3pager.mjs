// J3Pager against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 5: First page and Last page in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .prev-next`;

export default {
  id: "j3pager",
  route: "/components/j3pager/",
  v138: { hash: "j3pager" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3Pager",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    link: ":scope > a",
  },
  states: {
    "first-page": {
      inventory: "First page",
      drive: "rest",
      v138: unit(1),
      kit: "#pk-pager",
      props: {
        next: { label: "Reference", id: "build-docs-reference" },
      },
    },
    "last-page": {
      inventory: "Last page",
      drive: "rest",
      v138: unit(2),
      kit: "#pk-pager",
      props: {
        previous: { label: "Getting started", id: "build-docs-getting-started" },
      },
    },
  },
  allow: [],
};
