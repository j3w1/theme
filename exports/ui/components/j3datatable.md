# @j3w1/ui 5.0.0-alpha.0 — J3DataTable

Theme 5.0.0-alpha.0 · Data display > Tables

[Documentation](https://j3w1.github.io/theme/components/j3datatable/)

Sort, filter and select multiple records before applying an action.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DataTable, type J3TableColumn, type J3TableRowKey, type J3TableSort } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "id", label: "Component", filter: "text" },
  { key: "group", label: "Group", filter: ["Navigation", "Data display", "Actions"] },
  { key: "states", label: "States", numeric: true },
];

const rows = [
  { id: "J3Tabs", group: "Navigation", states: 7 },
  { id: "J3Table", group: "Data display", states: 5 },
  { id: "J3DataTable", group: "Data display", states: 8 },
  { id: "J3Button", group: "Actions", states: 6 },
];

const sort = ref<J3TableSort>({ key: "id", direction: "asc" });
const selected = ref<J3TableRowKey[]>(["J3Tabs"]);
const filters = ref<Record<string, string | number>>({ id: "", group: "" });
</script>

<template>
  <J3DataTable
    label="Component states"
    :columns="columns"
    :rows="rows"
    filterable
    select-rows
    :page-size="3"
    v-model:sort="sort"
    v-model:selected="selected"
    v-model:filters="filters"
  />
</template>
```

## Usage

Keep ids stable across sorting. The header checkbox targets the filtered set. Listen for bulk before changing records.

### Do and don't

- Do: Use J3DataTable whenever rows can be sorted, filtered or selected.
- Do: Give every row a unique, stable ID. Without one, a tick or an unsaved edit can land on a different row when the rows change.
- Don't: Don’t count on virtual mode for a table with custom cells, editable content, a stacked layout or no explicit row-key: it renders every row. Paginate it instead.

### On phones

Use stacked rows to compare fields within one record. The table view supports horizontal scrolling.

## States

- Selected row (checked, #0d0707 lift)
- Clickable hover (#0d0707 lift)

## Keyboard

Tab moves in source order through the toolbar J3SearchField (when filterable without inline column filters), the Show numbers J3Switch, any actions-slot controls, bulk-bar actions (Apply and Clear selection when enabled rows are selected), the J3ScrollArea viewport when it scrolls, the header select-all J3Checkbox and sortable column header buttons (Enter and Space toggle ascending/descending order and update aria-sort), inline column filters (when columns declare filter), enabled row checkboxes and any interactive controls supplied through the cell slot, and the private internal pagination buttons (Previous, page numbers and Next on fine pointers, or Load more on coarse pointers when pageSize produces more than one page; focus stays on the activated page button across window shifts and moves to the current page when Previous or Next disables). In a windowed table ArrowUp, ArrowDown, PageUp, PageDown, Home and End on a row checkbox move focus through all displayed rows, skipping disabled rows. A focused row stays rendered while it is scrolled out of view, and comes back into view after a sort. Controls inside the table draw a 1 px solid v5 focus ring 3 px inside their edge; pagination buttons draw a 1 px solid v5 focus ring 1 px inside their edge. Disabled rows and their checkboxes are skipped.

## Accessibility

Composes J3Table with client-side searching, inline per-column filtering (J3Select with strict option value matching for option arrays, J3TextField for text filters), Show numbers toggle, sortable headers (arrow ↑/↓ placed on the side away from the alignment edge: left of numeric headers, right of text headers, with zero horizontal inset), match highlighting via J3Match (preserving original spelling and accent/case-insensitive word matching), multi-row selection with stable source row identity, an indeterminate header checkbox targeting only enabled filtered rows, a bulk bar reporting the pluralized active enabled selected count with Apply and Clear selection actions (excluding disabled rows while preserving enabled selections hidden by filters), and client-side pagination through a private internal nav (not exported; removal trigger C2-09 #389 J3Pagination; switches to Load more on coarse pointers). A table with more than 200 displayed rows renders only the rows in view plus 4 on each side (overscan), in a scroll region up to 360 px high (height) with a sticky header, spacer rows, stripes by logical row, aria-rowcount and aria-rowindex; virtual=true windows shorter tables and virtual=false turns windowing off. Only read-only tables with stable row IDs are windowed: set rowKey explicitly, even for "id", and give every displayed row a unique, non-empty string or finite number. A table renders all its rows, even with virtual=true, when rowKey is not set, when an ID is missing, non-finite or duplicated, when it uses the cell slot or the stacked layout, and when it, a cell or an ancestor has a contenteditable attribute, the document is in design mode, or it sits in a shadow root. A table that gains one of these while mounted switches to all rows; after a cell slot or editable content it stays that way. A table that is moved into an editable element or a shadow root switches at the next input, scroll or update. Windowed rows keep one height, the tallest measured so far, and their cells stay on one line; rowHeight is the estimate used on the server and until a row is measured. On coarse pointers Load more keeps the scroll position. Browser find, select all and printing only reach rendered rows. measure() reads the geometry again and scrollToIndex() brings a displayed row to the start (default), center, end or nearest edge. Selectable or clickable non-disabled rows lift to v5 hover fill and v5 heading text under hover pointers (A114); plain read-only rows and disabled rows (row.disabled true, aria-disabled="true", disabled checkboxes, A31) keep their rest look under the pointer. Selection follows the provider and defaults to on for content.

## Focus ring

- The toolbar search input (when filterable without inline column filters): no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Show numbers switch: 1 px solid v5 focus red, 2 px outside its edge.
- The bulk apply button (when rows are selected): J3Button's ring.
- The Clear selection button (when rows are selected): J3Button's ring.
- The select-all header checkbox (when selectRows is enabled): 1 px solid v5 focus red, 3 px inside its edge.
- Each sortable column header button: 1 px solid v5 focus red, 3 px inside its edge.
- Each enabled row selection checkbox (when selectRows is enabled): 1 px solid v5 focus red, 3 px inside its edge.
- The Next page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.
- The current page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.
- An inactive page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` |
| `columns` | `readonly J3TableColumn[]` | No | — |
| `columnSet` | `readonly J3TableRow[]` | No | — |
| `rows` | `readonly J3TableRow[]` | No | — |
| `rowKey` | `string` | No | — |
| `label` | `string` | No | — |
| `empty` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `showNumbers` | `boolean` | No | `false` |
| `sort` | `J3TableSort` | No | — |
| `selected` | `readonly J3TableRowKey[]` | No | — |
| `selectRows` | `boolean` | No | `false` |
| `filterable` | `boolean` | No | `false` |
| `filters` | `Readonly<Record<string, J3ChoiceValue>>` | No | — |
| `query` | `string` | No | — |
| `pageSize` | `number` | No | — |
| `bulkLabel` | `string` | No | — |
| `virtual` | `boolean` | No | — |
| `height` | `number` | No | — |
| `rowHeight` | `number` | No | — |
| `overscan` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number; highlight: (value: unknown) => unknown }` |
| `bulk` | `scope: { selected: readonly J3TableRowKey[] }` |
| `empty` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:sort` | `sort: J3TableSort` |
| `update:selected` | `selected: J3TableRowKey[]` |
| `update:query` | `query: string` |
| `update:filters` | `filters: Record<string, J3ChoiceValue>` |
| `bulk` | `selected: J3TableRowKey[]` |
| `retry` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` |

## Tokens

- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-structure`
- `--color-v5-text`
- `--color-v5-zebra`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-20`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`

## Related

- [J3Table](https://j3w1.github.io/theme/components/j3table/)
- [J3FilterBar](https://j3w1.github.io/theme/components/j3filterbar/)
