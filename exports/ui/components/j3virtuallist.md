# @j3w1/ui 5.8.1 — J3VirtualList

Theme 5.8.1 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3virtuallist/)

Render only the visible slice of a large fixed-height list.

## Example

```vue
<script setup lang="ts">
import { J3Stack, J3Status, J3VirtualList } from "@j3w1/ui";

const events = Array.from({ length: 10000 }, (_, i) => `#${String(i + 1).padStart(5, "0")}  event.tokens.verified`);
</script>

<template>
  <J3Stack>
    <small style="font-size: var(--v5-type-font-caption); line-height: calc(1.230769rem * 0.8125)">10,000 rows · 26 px per row</small>
    <J3VirtualList :items="events" label="Token events" :height="182" :item-height="26">
      <template #item="{ item }">
        <div style="display: flex; justify-content: space-between; gap: 8px; width: 100%; min-width: 0">
          <span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ item }}</span>
          <J3Status state="ok" label="OK" />
        </div>
      </template>
    </J3VirtualList>
  </J3Stack>
</template>
```

## Usage

Choose a row height that fits one line without wrapping. Increase overscan for fast scrolling and enable multi-select when needed.

### Do and don't

- Do: Use J3VirtualList whenever a table, chat log, or list can exceed 200 rows.
- Don't: Don’t mount 5,000 unvirtualised DOM rows inside a settings or log pane.

### On phones

Only nearby rows mount as you scroll through a long list.

### Anatomy

1. **Viewport** renders the visible rows and a buffer.
2. **Row height** determines the offset for a requested index.

## States

- Windowed rows
- Empty list

## Keyboard

The list scrolls inside J3ScrollArea: when the rows overflow, its viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.

## Accessibility

Draws only the visible rows plus the overscan on each side, each placed at its index times itemHeight (26 px by default). The rows form a list; each row is a listitem with aria-setsize and aria-posinset for its place in the whole list, so assistive technology reports the full count. The scroll region is named by label (default "Rows"); give each list its own. It is 240 px tall unless the height prop or your CSS sizes it (height: 100% inside a sized parent, a grid cell or a flex row, or flex: 1 in a column); before it can measure (on the server) the window assumes that height or 240 px. Rows are keyed by itemKey, else the item's id, else the index. A 1 px v5 track frame counts in that height, and 12 px stay free at the end of the viewport. Rows have no stripes and no lines between them. An empty list shows the empty slot (default "No items") and no list role. Selection follows the provider and defaults to on for content. The component is not generic: items and the item slot's item are typed unknown, so cast the item to your row type inside the slot. Row content starts at the top of the row; to centre it, set height: 100%, display: flex and align-items: center on the slot element. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

## Focus ring

- Its scroll area's viewport, when the list scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly unknown[]` | Yes | — | Ordered entries to display. |
| `itemHeight` | `number` | No | `26` | Height of each virtual row in pixels. |
| `overscan` | `number` | No | `4` | Extra rows to mount outside the viewport. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `label` | `string` | No | `"Rows"` | Visible or accessible name of the control. |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — | Return a unique key for each item, so a row keeps its state when the list changes. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: unknown; index: number }` | Provide custom item content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `range` | `range: { start: number; end: number }` | Emits the range of visible rows. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Measure the list again after its size changes. |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` | Bring the requested row into view. |

## Tokens

- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-track`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
