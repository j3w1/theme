// J3FileBrowser against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C5 row 2: Selected row and Empty folder in #states.
const unit = (n) => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .j3-files-shell`;

export default {
  id: "j3filebrowser",
  route: "/components/j3filebrowser/",
  v138: { hash: "j3filebrowser" },
  kit: {
    fixture: "/tests/browser/parity-file-browser.ts",
    component: "J3FileBrowser",
    width: "container",
    props: {},
  },
  parts: {
    root: ":scope",
    splitter: ":scope > .j3-files",
    footer: ":scope > .j3-files-footer",
  },
  states: {
    "selected-row": {
      inventory: "Selected row",
      drive: "rest",
      v138: unit(1),
      kit: "#pf-browser",
      props: {
        items: [
          { id: "tokens.css", label: "tokens.css" },
          { id: "styles.css", label: "styles.css" },
        ],
        modelValue: "tokens.css",
        footer: "2 items · 1 selected",
        detailText: "tokens.css · 18 KB · Dec 10 08:58",
      },
    },
    "empty-folder": {
      inventory: "Empty folder",
      drive: "rest",
      v138: unit(2),
      kit: "#pf-browser",
      props: {
        items: [{ id: "styles", label: "styles" }],
        modelValue: "styles",
        footer: "0 items",
        emptyTitle: "Folder is empty",
      },
    },
  },
  allow: [],
};
