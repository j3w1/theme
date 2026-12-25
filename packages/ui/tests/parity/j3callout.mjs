// J3Callout against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 10: Tip and Error in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-callout`;

export default {
  id: "j3callout",
  route: "/components/j3callout/",
  v138: { hash: "j3callout" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3Callout",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    title: ":scope > .j3-callout-title",
  },
  states: {
    tip: {
      inventory: "Tip",
      drive: "rest",
      v138: unit(1),
      kit: "#pk-callout",
      props: {
        kind: "tip",
        text: "Pin a route.",
      },
    },
    error: {
      inventory: "Error",
      drive: "rest",
      v138: unit(2),
      kit: "#pk-callout",
      props: {
        kind: "error",
        text: "Check the destination.",
      },
    },
  },
  allow: [],
};
