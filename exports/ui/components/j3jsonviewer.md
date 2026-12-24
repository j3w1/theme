# @j3w1/ui 5.0.0-alpha.0 — J3JsonViewer

Theme 5.0.0-alpha.0 · Developer tools > Runtime

[Documentation](https://j3w1.github.io/theme/components/j3jsonviewer/)

Inspect a nested record and copy an exact property path or value.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3JsonViewer, type J3JsonSelectPayload } from "@j3w1/ui";

const order = {
  id: "R14",
  items: 18,
  shipment: { origin: "Yiwu", verified: true },
};
const selected = ref<J3JsonSelectPayload | null>(null);
</script>

<template>
  <J3JsonViewer
    label="order"
    :value="order"
    :expand-depth="2"
    selectable
    @select="(payload) => { selected = payload; }"
  />
</template>
```

## Usage

Use disclosure controls to expand each branch. Selecting a property emits its path and raw value.

### Do and don't

- Do: Start large documents with only the first level open.
- Don't: Avoid expanding every branch on load.

### On phones

Tap a disclosure control to open a branch. The copy action stays visible.

### Anatomy

1. **Keys** identify nested values.
2. **Disclosure** reveals children.
3. **Path action** copies the address of a value.

## States

- Expanded branch
- Collapsed object

## Keyboard

Roving tabindex keeps the tree as one tab stop on the active treeitem row (plus the visible Copy $ or Copy path button when copyable is true). ArrowDown and ArrowUp move between visible tree rows; Home and End jump to the first and last rows; ArrowRight expands a collapsed branch or moves to its first child; ArrowLeft collapses an expanded branch or moves to its parent; Enter and Space select the row and toggle branches.

## Accessibility

Exposes role tree named by label (default "JSON") with role treeitem rows carrying aria-level, aria-posinset, aria-setsize, aria-selected, aria-expanded on collapsible branches, and an owned role group linking each expanded branch to its direct children (pure closing-brace lines are aria-hidden). Renders on v5 canvas in a 1 px v5 line frame (up to 480 px, horizontally scrollable under the kit scrollbar for long literals; on touch each branch arrow has a 24 px target) with 12 / 19 px mono text (D-061 rem products), 22 px minimum row height, 16 px indentation per level and syntax roles for properties, strings, numbers, brackets, operators and sky boolean/null keywords. Circular references render safely as "[Circular]". Copy $ stays available on the root (expanded or collapsed) and Copy path appears on the selected nested row. Selection follows the provider and defaults to on for content.

## Focus ring

- The active tree row (roving tabindex 0): 1 px solid v5 focus red, 1 px inside its edge.
- The Copy button (when copyable): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `unknown` | No | — | Current value to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `expandDepth` | `number` | No | `2` | Number of levels opened initially. |
| `copyable` | `boolean` | No | `true` | Allow the reader to copy values. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `payload: J3JsonSelectPayload` | Emits the chosen entry. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-sky`
- `--color-v5-syntax-bracket`
- `--color-v5-syntax-number`
- `--color-v5-syntax-operator`
- `--color-v5-syntax-property`
- `--color-v5-syntax-string`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-20`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Code](https://j3w1.github.io/theme/components/j3code/)
- [J3CodeEditor](https://j3w1.github.io/theme/components/j3codeeditor/)
- [J3EditorSearch](https://j3w1.github.io/theme/components/j3editorsearch/)
- [J3DiffView](https://j3w1.github.io/theme/components/j3diffview/)
- [J3Terminal](https://j3w1.github.io/theme/components/j3terminal/)
- [J3LogViewer](https://j3w1.github.io/theme/components/j3logviewer/)
- [J3Diagnostics](https://j3w1.github.io/theme/components/j3diagnostics/)
- [J3SettingsPanel](https://j3w1.github.io/theme/components/j3settingspanel/)
