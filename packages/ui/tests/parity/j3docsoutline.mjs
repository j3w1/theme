// J3DocsOutline against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 2: Active section in #states.
export default {
  id: "j3docsoutline",
  route: "/components/j3docsoutline/",
  v138: { hash: "j3docsoutline" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3DocsOutline",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    heading: ":scope h4",
    activeLink: ':scope a[aria-current="location"]',
  },
  states: {
    "active-section": {
      inventory: "Active section",
      drive: "rest",
      v138: "#states .state-render > .outline",
      kit: "#pk-docs-outline",
      props: {
        items: [
          { id: "usage", text: "Usage" },
          { id: "examples", text: "Examples" },
          { id: "api", text: "API" },
        ],
        active: "api",
        prefix: "j3docsoutline-",
      },
    },
  },
  allow: [],
};
