// J3JsonViewer against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 17: Expanded branch and Collapsed object in #states.
// Analyst A85 (option A): frozen docs-site-v1.38.html (offset 2562359) forgot :expand-depth="1"
// on #states specimen #2 ("Collapsed object") while defaulting expandDepth to 2 (offset 1007002),
// so v1.38 renders { config: { count: 2 } } expanded at rest; parity compares the frozen specimen
// as rendered (no click drive), while unit/browser specs verify collapsed "{ 1 key }" behaviour.
const stateUnit = (n, sel) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > ${sel}`;

export default {
  id: "j3jsonviewer",
  route: "/components/j3jsonviewer/",
  v138: { hash: "j3jsonviewer" },
  kit: {
    fixture: "/tests/browser/parity-runtime-tools.ts",
    component: "J3JsonViewer",
    width: "container",
    props: {},
  },
  parts: { root: ":scope" },
  states: {
    "expanded-branch": { inventory: "Expanded branch", drive: "rest", v138: stateUnit(1, ".j3-json-root"), kit: "#pd-json-expanded" },
    "collapsed-object": { inventory: "Collapsed object", drive: "rest", v138: stateUnit(2, ".j3-json-root"), kit: "#pd-json-collapsed" },
  },
  allow: [],
};
