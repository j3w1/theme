// J3Diagnostics against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 18: Error row, Warning row and Clean (0 problems) in #states.
const stateUnit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;

export default {
  id: "j3diagnostics",
  route: "/components/j3diagnostics/",
  v138: { hash: "j3diagnostics" },
  kit: {
    fixture: "/tests/browser/parity-runtime-tools.ts",
    component: "J3Diagnostics",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    "error-row": { inventory: "Error row", drive: "rest", v138: stateUnit(1, ".problems"), kit: "#pd-diag-error" },
    "warning-row": { inventory: "Warning row", drive: "rest", v138: stateUnit(2, ".problems"), kit: "#pd-diag-warning" },
    clean: { inventory: "Clean (0 problems)", drive: "rest", v138: stateUnit(3, ".problems"), kit: "#pd-diag-clean" },
  },
  allow: [],
};
