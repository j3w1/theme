// J3DosAndDonts against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 9: Paired guidance in #states.
export default {
  id: "j3dosanddonts",
  route: "/components/j3dosanddonts/",
  v138: { hash: "j3dosanddonts" },
  kit: {
    fixture: "/tests/browser/parity-docs-kit.ts",
    component: "J3DosAndDonts",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    doCard: ":scope > div:first-child",
    dontCard: ":scope > div:last-child",
  },
  states: {
    "paired-guidance": {
      inventory: "Paired guidance",
      drive: "rest",
      v138: "#states .state-render > .dd",
      kit: "#pk-dos-and-donts",
      props: {
        good: "Give a precise ETA and the time of the last update.",
        bad: "Avoid reporting an estimate as a confirmed arrival.",
      },
    },
  },
  allow: [],
};
