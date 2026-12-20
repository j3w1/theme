// J3DiffView against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 14: Added (#0f2a17), Removed (#3a1110) and Changed (#2a2210) in #states.
// Analyst A50 named allowance (not pixel pins; removal trigger: C6-01 #296):
// All 300 captures match with valuesEqual=true and rectsEqual=true on root, line, gutter, marker and text,
// with 0 changed pixels outside the syntax-coloured .j3-diff-text column (border, 2 px left stripe, gutter,
// divider, +/-/~ marker and row fill are pixel-exact). Only the syntax-coloured glyph pixels inside
// .j3-diff-text differ until C6-01 (#296) lands the role-mapped Shiki TextMate theme in
// packages/ui/src/code.ts and populates code-registry.ts. Per-capture proof recorded in
// /home/j3w1/evidence/theme/job-c6-06-diff-terminal/parity/j3diffview-a50-report.md (.json).
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-patch`;

export default {
  id: "j3diffview",
  route: "/components/j3diffview/",
  v138: { hash: "j3diffview" },
  kit: {
    fixture: "/tests/browser/parity-diff-terminal.ts",
    component: "J3DiffView",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    line: ":is(.j3-diff, .j3-diff-line)",
    gutter: ":is(.j3-diff, .j3-diff-line) > small",
    marker: ":is(.j3-diff, .j3-diff-line) > b",
    text: ":is(.j3-diff, .j3-diff-line) > span",
  },
  states: {
    added: { inventory: "Added (#0f2a17)", drive: "rest", v138: stateUnit(1), kit: "#pd-diff-added" },
    removed: { inventory: "Removed (#3a1110)", drive: "rest", v138: stateUnit(2), kit: "#pd-diff-removed" },
    changed: { inventory: "Changed (#2a2210)", drive: "rest", v138: stateUnit(3), kit: "#pd-diff-changed" },
  },
  allow: [],
};
