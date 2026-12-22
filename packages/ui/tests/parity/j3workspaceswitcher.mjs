// J3WorkspaceSwitcher against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory C2 row 10. The page has one state, the live Example (Workboard current of two workspaces); Examples and
// States repeat it disabled. Closed and hover read the example, open presses its real trigger and compares the list
// (a bottom sheet on touch), and disabled reads Examples. The phone filter needs five workspaces, which this page
// never shows, so filtered has no v1.38 specimen here; workspace-switcher.spec.mjs covers it.
const example = "#example .usage-spec > .j3-choice";
const disabled = "#examples .usage-spec > .j3-choice";
const kit = ".j3-workspace-switcher";
const list = ".j3-workspace-switcher .j3-popover-panel";

export default {
  id: "j3workspaceswitcher",
  route: "/components/j3workspaceswitcher/",
  v138: { hash: "j3workspaceswitcher" },
  kit: {
    fixture: "/tests/browser/parity-workspace-switcher.ts",
    component: "J3WorkspaceSwitcher",
    props: {
      label: "Workspace", modelValue: "work",
      items: [{ id: "work", label: "Workboard" }, { id: "trade", label: "Trade · /trade" }],
    },
  },
  parts: {
    root: ":scope",
    // The trigger of a closed switcher, the current workspace of an open list.
    current: ':scope button:is([aria-haspopup="listbox"], [aria-selected="true"])',
  },
  states: {
    closed: { inventory: "Closed, current workspace (Example)", drive: "rest", v138: example, kit },
    hover: { inventory: "Closed, under the pointer (Example)", drive: "hover", target: "current", v138: example, kit },
    focus: { inventory: "Closed, keyboard focus (Example)", drive: "focus", target: "current", v138: example, kit },
    open: {
      inventory: "Open, current workspace checked (Example)", drive: "rest", scrollLayer: true,
      v138: `${example} .j3-fly`,
      v138Open: { trigger: `${example} button.j3-picker`, selector: `${example} .j3-fly:popover-open`, whenHidden: true },
      kit: list, props: { open: true },
    },
    disabled: { inventory: "Disabled (Examples)", drive: "rest", v138: disabled, kit, props: { disabled: true } },
  },
  allow: [
    {
      // The trigger is J3Select's, whose own description (j3select.mjs) carries the same ruling. The hover pixels stay
      // unpinned until a hosted run measures them, so the hover state still fails on pixels.
      ruling: "A70.1 field hover brightens the border only",
      cause: "The v1.38 picker inherits a row hover fill. The select keeps its canvas fill and the same active border.",
      removalTrigger: "permanent",
      id: "a70-1-trigger-hover-fill", state: "hover", touch: false,
      part: "current", property: "background-color", v138: "rgb(13, 7, 7)", kit: "rgb(0, 0, 0)",
    },
  ],
};
