// J3VersionSwitch against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 4: Archive in #states (#states .state-render .vchip).
export default {
  id: "j3versionswitch",
  route: "/components/j3versionswitch/",
  v138: { hash: "j3versionswitch" },
  kit: {
    fixture: "/tests/browser/parity-docs-nav.ts",
    component: "J3VersionSwitch",
    props: {},
  },
  parts: {
    root: ":scope",
    trigger: "button",
  },
  states: {
    archive: {
      inventory: "Archive",
      drive: "rest",
      v138: "#states .state-render .vchip",
      kit: "#pd-version-switch",
      props: {
        label: "2.2",
        options: [
          { id: "current", label: "2.3 · current" },
          { id: "previous", label: "2.2 · archive" },
        ],
      },
    },
  },
  allow: [],
};
