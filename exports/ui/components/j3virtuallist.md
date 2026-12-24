# @j3w1/ui 5.0.0-alpha.0 — J3VirtualList

Theme 5.0.0-alpha.0 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3virtuallist/)

Render only the visible slice of a large fixed-height list.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3VirtualList, type J3VirtualListRange } from "@j3w1/ui";

const orders = Array.from({ length: 10000 }, (_, i) => `Order ${1001 + i}`);
const shown = ref<J3VirtualListRange>({ start: 0, end: 0 });
</script>

<template>
  <J3VirtualList :items="orders" label="Orders" :height="240" @range="shown = $event">
    <template #item="{ item, index }">{{ index + 1 }}. {{ item }}</template>
    <template #empty>No orders yet</template>
  </J3VirtualList>
  <p>Drawing rows {{ shown.start + 1 }} to {{ shown.end }} of {{ orders.length }}</p>
</template>
```

## Usage

Choose an item height that fits one row without wrapping. Increase overscan for quick scrolling and inspect the range event.

### Do and don't

- Do: Use J3VirtualList whenever a table, chat log, or list can exceed 200 rows.
- Don't: Don’t mount 5,000 unvirtualised DOM rows inside a settings or log pane.

### On phones

Only nearby rows mount as you scroll through a long list.

## States

- Windowed rows
- Empty list

## Keyboard

The list scrolls inside J3ScrollArea: when the rows overflow, its viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.

## Accessibility

Draws only the visible rows plus the overscan on each side, each placed at its index times itemHeight (26 px by default). The rows form a list; each row is a listitem with aria-setsize and aria-posinset for its place in the whole list, so assistive technology reports the full count. The scroll region is named by label (default "Rows"); give each list its own. It is 240 px tall unless the height prop or your CSS sizes it (height: 100% inside a sized parent, a grid cell or a flex row, or flex: 1 in a column); before it can measure (on the server) the window assumes that height or 240 px. Rows are keyed by itemKey, else the item's id, else the index. A 1 px v5 track frame counts in that height, and 12 px stay free at the end of the viewport. Rows have no stripes and no lines between them, as in v1.38. An empty list shows the empty slot (default "No items") and no list role. Selection follows the provider and defaults to on for content. The component is not generic: items and the item slot's item are typed unknown, so cast the item to your row type inside the slot.

## Focus ring

- Its scroll area's viewport, when the list scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly unknown[]` | Yes | — |
| `itemHeight` | `number` | No | `26` |
| `overscan` | `number` | No | `4` |
| `height` | `number` | No | — |
| `label` | `string` | No | `"Rows"` |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: unknown; index: number }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `range` | `range: { start: number; end: number }` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` |

## Tokens

- `--color-v5-muted`
- `--color-v5-track`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-8`

## Related

- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
