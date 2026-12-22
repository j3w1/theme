// J3ShortcutsDialog against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 24 (Overlays > Dialogs): Grouped rows and Filtered match in #states. v1.38 draws each state as an
// open inline dialog in a 300 px box, so both sides crop that open dialog, as j3dialog.mjs does.
const stateUnit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample > section.inline-dialog`;
const kit = "#parity-shortcuts";

export default {
  id: "j3shortcutsdialog",
  route: "/components/j3shortcutsdialog/",
  v138: { hash: "j3shortcutsdialog" },
  kit: {
    fixture: "/tests/browser/parity-dialog-drawer.ts",
    component: "J3ShortcutsDialog",
    width: "container",
    props: { id: "parity-shortcuts", open: true, stage: "dialog-state" },
  },
  parts: {
    root: ":scope",
    content: ":scope > div",
    header: ":scope > div > header",
    title: ":scope > div > header > h3",
    close: ":scope > div > header > button",
    closeGlyph: ":scope > div > header > button svg",
    body: ":is(.scrolled, .j3-scroll-area-content)",
    row: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child",
    label: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:first-child",
    keys: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:last-child",
    key: ":is(.j3-keys, .j3-shortcuts-dialog-row):last-child > span:last-child > kbd:last-child",
  },
  states: {
    grouped: {
      inventory: "Grouped rows",
      drive: "rest",
      v138: stateUnit(1),
      kit,
      props: {
        title: "Shortcuts",
        items: [{ label: "Search", keys: ["/"] }, { label: "Save", keys: ["Ctrl", "S"] }, { label: "Dismiss", keys: ["Esc"] }],
      },
    },
    filtered: {
      inventory: "Filtered match",
      drive: "rest",
      v138: stateUnit(2),
      kit,
      props: { title: "Shortcuts · “save”", items: [{ label: "Save", keys: ["Ctrl", "S"] }] },
    },
  },
  // Differences are pinned only from hosted runs under an Analyst ruling (#394).
  allow: [],
};
