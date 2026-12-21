# @j3w1/ui 5.0.0-alpha.0 — J3FileBrowser

Theme 5.0.0-alpha.0 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3filebrowser/)

Browse nested files beside a detail pane.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3FileBrowser } from "@j3w1/ui";

const current = ref<string | number>("tokens.css");
const items = [
  { id: "tokens.css", label: "tokens.css" },
  { id: "styles.css", label: "styles.css" },
];
</script>

<template>
  <J3FileBrowser v-model="current" :items="items" footer="2 items · 1 selected">
    <template #detail="{ id }">
      <span>{{ id }} · 18 KB</span>
    </template>
  </J3FileBrowser>
</template>
```

## Usage

Arrow keys expand folders. The parent decides what to show for the selected id. The splitter stacks on narrow screens.

### Do and don't

- Do: Keep Details view as default for scannable sizes and timestamps; keep breadcrumbs clickable.
- Don't: Don’t hide file sizes or omit keyboard Backspace navigation to parent folders.

### On phones

Folders and pins sit in separate groups. Long names wrap instead of losing the extension.

## States

- Selected row
- Empty folder

## Keyboard

In classic mode, Tab moves through any pinned place buttons, the J3Tree folder stop (arrow keys navigate and expand/collapse branches, Enter opens), and the J3Splitter divider. In explorer mode, Tab moves through window tabs (ArrowLeft/ArrowRight/Home/End switch tabs; Close buttons sit beside each tab outside role tab), Back/Forward/Up/Refresh buttons, scrollable clickable breadcrumb segments, the Commands toolbar (roving tabindex with ArrowLeft/ArrowRight/Home/End across enabled commands and J3Menu triggers), navigation pane places and folders, sortable column headers and keyboard-operable column resize separators (ArrowLeft/ArrowRight resize, Home resets, Escape cancels pointer drag), collapsible date groups, and the active file row (roving tabindex with ArrowUp/ArrowDown/Home/End across visible rows, Space selects, Enter selects and opens); pressing Backspace navigates up when parent navigation is available.

## Accessibility

Supports two layouts: classic tree-and-detail view inside J3Splitter (30 % initial split, stacking on narrow screens, optional Pinned places list, treeLabel, bar slot, detail slot with J3EmptyState fallback, and polite status footer) and Windows 11-style Explorer mode (explorer true) with a tablist linked by aria-controls to its tabpanel plus sibling Close and New tab buttons, Back/Forward/Up/Refresh controls governed by canBack/canForward/canUp with themed J3Tooltip hints (no native title attributes), horizontally scrollable Address breadcrumbs (aria-current="location" on the current segment), a composite role toolbar with tertiary J3Menu triggers (New, Sort, View) and selection/clipboard-gated actions (Cut, Copy, Paste, Rename, Share, Delete), a responsive Navigation pane hidden at 720 px and below (Locations with color.v5.select current highlight, Folders J3Tree, and Pinned items), a role grid details view with sortable aria-sort columns (deterministic locale sorting for dates and sizes), pointer-capture and keyboard-operable column separators (Escape cancels pointer drag), collapsible date groups inside valid role row/rowheader wrappers with live aria-rowcount and aria-rowindex, D-079/D-080 selected rows (color.v5.explorer-selected fill and color.v5.explorer-selected-border frame, with forced-colours Highlight/HighlightText mapping), and a status bar. Container queries hide the navigation pane at 720 px and hide the Type column and resize handles at 480 px while preserving usable Name track width at 200 % text scaling. Selection follows the provider and defaults to on for content.

## Focus ring

- Each pinned place button (when places is set in classic mode): 1 px solid v5 focus red, 1 px inside its edge.
- The folder tree's one tab stop: the focused or first enabled tree item: 1 px solid v5 focus red, 3 px inside its edge.
- The pane splitter handle (classic mode): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3TreeItem[]` | No | — |
| `modelValue` | `string \| number` | No | — |
| `expanded` | `readonly (string \| number)[]` | No | — |
| `places` | `readonly J3FileBrowserPlace[]` | No | — |
| `treeLabel` | `string` | No | — |
| `footer` | `string` | No | — |
| `explorer` | `boolean` | No | `false` |
| `tabs` | `readonly J3FileBrowserTab[]` | No | — |
| `path` | `readonly J3FileBrowserPathSegment[]` | No | — |
| `rows` | `readonly J3FileBrowserRow[]` | No | — |
| `selected` | `string \| number` | No | — |
| `pinned` | `readonly J3FileBrowserPlace[]` | No | — |
| `total` | `number` | No | — |
| `clipboard` | `boolean` | No | `false` |
| `canBack` | `boolean` | No | `true` |
| `canForward` | `boolean` | No | `false` |
| `canUp` | `boolean` | No | — |
| `currentPlace` | `string` | No | — |
| `stack` | `boolean` | No | `true` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `detail` | `scope: { id: string \| number \| undefined }` |
| `bar` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string \| number` |
| `update:expanded` | `keys: Array<string \| number>` |
| `open` | `item: J3TreeItem \| J3FileBrowserRow` |
| `place` | `place: J3FileBrowserPlace` |
| `update:selected` | `id: string \| number` |
| `command` | `name: string` |
| `navigate` | `target: J3FileBrowserPathSegment` |
| `tab` | `tab: J3FileBrowserTab` |
| `close-tab` | `tab: J3FileBrowserTab` |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-explorer-selected`
- `--color-v5-explorer-selected-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
