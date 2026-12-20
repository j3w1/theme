// J3Menu against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 19 (Navigation > Commands) lists two states in the page's States card: Hover (#0d0707 lift) and
// Disabled (38%), plus the Example's full five-item menu (with leading icons, J3Kbd shortcuts, submenu chevron,
// divider, disabled row and danger row). Ruling A15: the States card draws static open-sample copies (.open-sample,
// inert) whose docs-only .open-sample.menu-state .j3-fly .j3-options rule sets min-width: 150px (156 px panel);
// parity-menu.ts passes that width through the anchorWidth fixture input (parityInputs) so J3Popover's real
// min-width = anchor.width matches the specimen floor while J3Menu's component CSS keeps no docs-page min-width.
// The Hover card is a held copy (.state-render.hold-hover), so the kit reaches hover by real pointer input on the
// item (target: "item"); on touch profiles hover is not reachable (A25 F) and the kit opens as the P1 bottom sheet
// (data-sheet) instead of a desktop anchored panel.
const stateFly = n => `#states .state-grid > .state-unit:nth-child(${n}) > .state-render > .open-sample .j3-fly`;
const exampleFly = "#example .usage-spec[data-example=J3Menu] > .open-sample .j3-fly";
const kit = "#parity-menu .j3-popover-panel";

export default {
  id: "j3menu",
  route: "/components/j3menu/",
  v138: { hash: "j3menu" },
  kit: {
    fixture: "/tests/browser/parity-menu.ts",
    component: "J3Menu",
    props: { id: "parity-menu", label: "Actions", items: [] },
  },
  parts: {
    root: ":scope",
    item: ':scope [role="menu"] > [role="menuitem"]:first-child',
    icon: ':scope [role="menu"] > [role="menuitem"]:first-child > span:first-child',
    kbd: ':scope [role="menu"] > [role="menuitem"]:first-child kbd:first-child',
  },
  states: {
    hover: {
      inventory: "Hover (#0d0707 lift)",
      drive: { v138: "rest", kit: "hover" },
      target: "item",
      v138: stateFly(1),
      kit,
      props: {
        label: "Actions",
        anchorWidth: 156,
        items: [{ label: "Rename", value: "rename", icon: "edit", keys: ["F2"] }],
      },
    },
    disabled: {
      inventory: "Disabled (38%)",
      drive: "rest",
      v138: stateFly(2),
      kit,
      props: {
        label: "Actions",
        anchorWidth: 156,
        items: [{ label: "Paste", value: "paste", icon: "copy", keys: ["Ctrl", "V"], disabled: true }],
      },
    },
    example: {
      inventory: "Rest (Example menu with icons, keys, submenu, divider, disabled, danger)",
      drive: "rest",
      v138: exampleFly,
      kit,
      props: {
        label: "File",
        items: [
          { label: "New file", value: "new", icon: "plus", keys: ["N"] },
          { label: "Duplicate", value: "dup", icon: "copy", keys: ["D"] },
          { label: "Export as", value: "export", icon: "layers", submenu: true },
          { divider: true },
          { label: "Archive (locked)", value: "archive", icon: "lock", disabled: true },
          { label: "Delete", value: "delete", icon: "close", danger: true },
        ],
      },
    },
  },
  // No allow entries added without a named ruling (docs/ci.md#v138-parity-tool).
  allow: [],
};
