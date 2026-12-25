// J3Tree against the pinned v1.38 docs page, for scripts/tooling/parity.mjs (docs/ci.md).
// Inventory row 18 draws, in the page's States card: Selected row (checked, #0d0707 lift) and Disabled node (38%),
// each Archive; and in #example: the live nested Evidence tree (packages > ui > J3Button.vue, J3CopyButton.vue,
// tokens.css; docs > index.md; package.json) with open red branch triangles (decision 108), level indentation,
// and live hover and keyboard focus driven by real input.
const unit = n => `#states .state-unit:nth-child(${n}) > .state-render > .j3-tree`;
const example = '#example .usage-spec[data-example="J3Tree"] > .j3-tree';
const kit = "#parity-tree";
const exampleItems = [
  {
    id: "packages",
    label: "packages",
    children: [
      {
        id: "ui",
        label: "ui",
        children: ["J3Button.vue", "J3CopyButton.vue", "tokens.css"],
      },
    ],
  },
  { id: "docs", label: "docs", children: ["index.md"] },
  "package.json",
];
const exampleProps = {
  label: "Evidence",
  items: exampleItems,
  expanded: ["packages", "ui", "docs"],
  modelValue: "tokens.css",
};

export default {
  id: "j3tree",
  route: "/components/j3tree/",
  v138: { hash: "j3tree" },
  kit: {
    fixture: "/tests/browser/parity.ts",
    component: "J3Tree",
    width: "container",
    props: { id: "parity-tree", items: [{ label: "Archive" }] },
  },
  parts: {
    root: ":scope",
    first: ':scope > button[role="treeitem"]:first-of-type',
    last: ':scope > button[role="treeitem"]:last-of-type',
  },
  states: {
    selected: {
      inventory: "Selected row (checked, #0d0707 lift)",
      drive: "rest",
      v138: unit(1),
      kit,
      props: { modelValue: "Archive" },
    },
    disabled: {
      inventory: "Disabled node (38%)",
      drive: "rest",
      v138: unit(3),
      kit,
      props: { items: [{ label: "Archive", disabled: true }] },
    },
    example: {
      inventory: "Nested branches with open red triangles and selected file (#example)",
      drive: "rest",
      v138: example,
      kit,
      props: exampleProps,
    },
    hover: {
      inventory: "Hover row (#0d0707 lift, driven on unselected leaf in #example)",
      drive: "hover",
      target: "last",
      v138: example,
      kit,
      props: exampleProps,
    },
    focus: {
      inventory: "Focus on first treeitem (driven on #example)",
      drive: "focus",
      target: "first",
      v138: example,
      kit,
      props: exampleProps,
    },
  },
  allow: [],
};
