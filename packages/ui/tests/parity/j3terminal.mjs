// J3Terminal against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 15: Running (3 px bar), Exit 0 and Exit 1 in #states.
const stateUnit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;

export default {
  id: "j3terminal",
  route: "/components/j3terminal/",
  v138: { hash: "j3terminal" },
  kit: {
    fixture: "/tests/browser/parity-diff-terminal.ts",
    component: "J3Terminal",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    running: { inventory: "Running (3 px bar)", drive: "rest", v138: stateUnit(1, ".j3-terminal-wrap"), kit: "#pd-term-running" },
    "exit-0": { inventory: "Exit 0", drive: "rest", v138: stateUnit(2, ".j3-terminal"), kit: "#pd-term-exit-0" },
    "exit-1": { inventory: "Exit 1", drive: "rest", v138: stateUnit(3, ".j3-terminal"), kit: "#pd-term-exit-1" },
  },
  allow: [],
};
