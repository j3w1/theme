// J3CodeEditor against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C6 row 12: Editable (#000) and Read-only in #states.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-code-editor`;

export default {
  id: "j3codeeditor",
  route: "/components/j3codeeditor/",
  v138: { hash: "j3codeeditor" },
  kit: {
    fixture: "/tests/browser/parity-code-editor.ts",
    component: "J3CodeEditor",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    toolbar: ":is(.j3-compact, .j3-code-editor-toolbar)",
    view: ":is(.j3-editor-view, .j3-code-editor-view)",
    surface: ":is(.j3-editor-surface, .j3-code-editor-surface)",
    paint: ":is(.j3-code-paint, .j3-code-editor-paint)",
    editor: ":is(textarea.j3-editor, textarea.j3-code-editor-input)",
  },
  states: {
    editable: { inventory: "Editable (#000)", drive: "rest", v138: stateUnit(1), kit: "#pc-ce-editable" },
    readonly: { inventory: "Read-only", drive: "rest", v138: stateUnit(2), kit: "#pc-ce-readonly" },
  },
  allow: [],
};
