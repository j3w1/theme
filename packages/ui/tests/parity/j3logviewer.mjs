// J3LogViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 16: Following tail and Paused (scrolled up) in #states.
const stateUnit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;

export default {
  id: "j3logviewer",
  route: "/components/j3logviewer/",
  v138: { hash: "j3logviewer" },
  kit: {
    fixture: "/tests/browser/parity-runtime-tools.ts",
    component: "J3LogViewer",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    "following-tail": { inventory: "Following tail", drive: "rest", v138: stateUnit(1, ".j3-log"), kit: "#pd-log-following" },
    paused: { inventory: "Paused (scrolled up)", drive: "rest", v138: stateUnit(2, ".j3-log"), kit: "#pd-log-paused" },
  },
  allow: [],
};
