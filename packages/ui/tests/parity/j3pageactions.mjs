// J3PageActions against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 6: Read only and Markdown open in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .page-actions`;

export default {
  id: "j3pageactions",
  route: "/components/j3pageactions/",
  v138: { hash: "j3pageactions" },
  kit: {
    fixture: "/tests/browser/parity-docs-nav.ts",
    component: "J3PageActions",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    copy: ":scope > :is(.j3-copy, .j3-copy-button) > button",
    toggle: ":scope > button",
  },
  states: {
    "read-only": {
      inventory: "Read only",
      drive: "rest",
      v138: unit(1),
      kit: "#pd-page-actions",
      props: {
        text: "# Welcome",
      },
    },
    "markdown-open": {
      inventory: "Markdown open",
      drive: "rest",
      v138: unit(2),
      kit: "#pd-page-actions",
      props: {
        text: "# Welcome",
        markdown: true,
      },
    },
  },
  allow: [],
};
