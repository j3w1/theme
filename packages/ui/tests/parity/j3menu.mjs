// J3Menu against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 19 (Navigation > Commands) lists two states in the page's States card: Hover (#0d0707 lift) and
// Disabled (38%), plus the Example's full five-item menu (with leading icons, J3Kbd shortcuts, submenu chevron,
// divider, disabled row and danger row). Ruling A15: the States card draws static open-sample copies (.open-sample,
// inert) whose docs-only .open-sample.menu-state .j3-fly .j3-options rule sets min-width: 150px (156 px panel);
// parity-menu.ts passes that width through the anchorWidth fixture input (parityInputs) so J3Popover's real
// min-width = anchor.width matches the specimen floor while J3Menu's component CSS keeps no docs-page min-width.
// The Hover card is a held copy (.state-render.hold-hover), so the kit reaches hover by real pointer input on the
// item (target: "item"). Every specimen renders inside a scroll-container layer (scrollLayer: true, A55.1).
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
      scrollLayer: true,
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
      scrollLayer: true,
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
      scrollLayer: true,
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
  allow: [
    {
      id: "a47-2-example-w412-no-reference",
      kind: "named",
      ruling: "Analyst A55.3 / A47.2: v1.38 hides the open J3Menu example sample at 600 px and below, so w412 and w412-touch examples are excluded as having no v1.38 reference; phone menu behaviour is covered by browser specs",
      cause: "v1.38 hides the open example sample at 600 px and below, leaving no reference at w412 or w412-touch",
      removalTrigger: "permanent",
      scope: { states: ["example"], widths: [412], touch: [false, true] },
    },
    {
      id: "a25-f-hover-touch-unreachable",
      kind: "named",
      ruling: "Analyst A55.4 / A25 F: touch profiles have no pointer hover, so w412-touch hover is unreachable and skipped",
      cause: "Pointer hover is unreachable on coarse-pointer touch profiles (w412-touch)",
      removalTrigger: "permanent",
      scope: { states: ["hover"], widths: [412], touch: [true] },
    },
    {
      id: "a55-4-disabled-touch-bottom-sheet",
      kind: "named",
      ruling: "Analyst A55.4 (owner approval 326): on coarse-pointer touch profiles J3Menu opens as the P1 bottom sheet (placed at 0,869 against v1.38's anchored popup at 25,466); values inside the sheet match and the backdrop is D-055",
      cause: "Touch menus open as a P1 bottom sheet at 0,869 instead of v1.38's anchored popup at 25,466 (approval 326); values inside the sheet match",
      removalTrigger: "permanent",
      scope: { states: ["disabled"], widths: [412], touch: [true] },
    },
  ],
};
