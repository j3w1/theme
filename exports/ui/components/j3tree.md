# @j3w1/ui 5.0.0-alpha.0 — J3Tree

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3tree/)

Navigate nested folders and select a file.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Provider, J3Tree, type J3TreeItem } from "@j3w1/ui";

const selection = ref<string | number>("draft");
const openBranches = ref<Array<string | number>>(["release"]);
const items: J3TreeItem[] = [
  {
    id: "release",
    label: "Release notes",
    children: [
      { id: "draft", label: "draft.md" },
      { id: "final", label: "signed.md" },
    ],
  },
  { id: "report", label: "checks.json" },
];
</script>

<template>
  <J3Provider>
    <J3Tree
      v-model="selection"
      v-model:expanded="openBranches"
      label="Evidence"
      :items="items"
    />
  </J3Provider>
</template>
```

## Usage

Right expands a branch or enters its first child. Left collapses it or returns to its parent. Keep expansion separate from selection.

### Do and don't

- Do: Make branch names distinct within a folder.
- Don't: Avoid deeply nested branches.

### On phones

Tap a folder to expand it. Indentation keeps children associated with their parent.

### Anatomy

1. **Disclosure** arrows appear on branches only.
2. **Indentation** shows depth.
3. **Selection** distinguishes the current item from keyboard focus.

## States

- Selected row (file icon, bold text, #0d0707 lift, aria-selected)
- Hover row (#0d0707 lift)
- Disabled node (38%)

## Keyboard

The tree is one tab stop: the focused or first enabled row. ArrowDown and ArrowUp move focus through visible enabled rows with wrapping, skipping disabled nodes, without changing selection; Home and End jump to the first and last enabled visible row. ArrowRight expands a collapsed branch or enters its first enabled child; ArrowLeft collapses an expanded branch or returns to its nearest enabled ancestor. Enter and Space activate the focused row to select it (and toggle expansion on branches). Tab leaves the tree.

## Accessibility

Renders role="tree" (named by label or aria-labelledby, defaulting to "Folders") containing native button role="treeitem" rows with aria-level, aria-selected, aria-expanded on branches only, and 14 px per-level logical inline-start indentation from an 8 px base. Branch nodes show an 8 x 10 px solid triangle (aria-hidden) in v5 muted when closed that rotates 90 deg and turns v5 active red when open (decision 108); leaf nodes show a 14 px file J3Icon inheriting row ink. Selected rows expose aria-selected="true" and draw bold v5 heading text on the #0d0707 v5 hover lift (keeping the file icon on leaves, never a checkmark); hovering enabled rows lifts to v5 hover and v5 heading ink on hover-capable pointers. Disabled nodes fade to 38 % with cursor not-allowed, no hover lift, and cannot be activated or reached by arrow navigation. Passing query filters branches using accent- and case-folded matching, auto-expands matching ancestors, and highlights matched characters in bold v5 heading ink. Keyboard focus draws a 1 px solid v5 focus ring 3 px inside the row, never after a mouse press; under forced colours, focus rings and open triangles use Highlight, and selected rows use Highlight with HighlightText ink, triangle and inset focus ring. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The tree's one tab stop: the focused or first enabled tree item: 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `items` | `readonly J3TreeItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `expanded` | `readonly (string \| number)[]` | No | — | Parent value for expanded. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TreeItem; query: string \| undefined }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `update:expanded` | `expanded: (string \| number)[]` | Write the new value to expanded. |
| `select` | `item: J3TreeItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-active`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-text`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
