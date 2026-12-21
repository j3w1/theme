// J3ApiTable against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 8: One event in #states.
export default {
  id: "j3apitable",
  route: "/components/j3apitable/",
  v138: { hash: "j3apitable" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3ApiTable",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    table: ':scope [role="table"]',
    code: ':scope [role="row"] > code',
  },
  states: {
    "one-event": {
      inventory: "One event",
      drive: "rest",
      v138: "#states .state-render > .grid-rail",
      kit: "#pk-api-table",
      props: {
        name: "Export",
        rows: [["@refresh", "event", "Request the latest estimate."]],
      },
    },
  },
  allow: [],
};
