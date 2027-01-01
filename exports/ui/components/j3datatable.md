# @j3w1/ui 5.7.0 — J3DataTable

Theme 5.7.0 · Data display > Tables

[Documentation](https://j3w1.github.io/theme/components/j3datatable/)

Sort, filter and select multiple records before applying an action.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DataTable, type J3TableColumn, type J3TableRowKey, type J3TableSort } from "@j3w1/ui";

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
  { id: "J3Menu", group: "Navigation", states: 4 },
  { id: "J3IconButton", group: "Actions", states: 5 },
];

const sort = ref<J3TableSort>({ key: "id", direction: "desc" });
const selected = ref<J3TableRowKey[]>(["J3Tabs"]);
const filters = ref<Record<string, string | number>>({ id: "tab", group: "" });
const message = ref("");
</script>

<template>
  <J3DataTable
    label="Component states"
    :columns="columns"
    :rows="rows"
    filterable
    select-rows
    :page-size="2"
    v-model:sort="sort"
    v-model:selected="selected"
    v-model:filters="filters"
  >
    <template #bulk>
      <J3Button variant="tertiary" @click="message = selected.join(', ')">Show names</J3Button>
      <small role="status">{{ message }}</small>
    </template>
  </J3DataTable>
</template>
```

## Usage

Keep ids stable across sorting. The header checkbox targets the filtered set. Listen for bulk before changing records. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

### Do and don't

- Do: Give every row a unique, stable ID. Without one, a row is known by its object: replace the object and its tick and unsaved edit are gone.
- Do: Keep every candidate row in columnSet when filtering outside the table.
- Don't: Avoid sizing a column from the current page alone.
- Don't: Don’t count on virtual mode for a table with custom cells, editable content, a stacked layout or no explicit row-key: it renders every row. Paginate it instead.

### On phones

Use stacked rows to compare fields within one record. The table view supports horizontal scrolling.

### Anatomy

1. **Header** holds sort controls above the records.
2. **Filters** narrow the results.
3. **Selection enables** actions on the chosen rows.

## States

- Selected row (checked, lift)
- Clickable hover (#0d0707 lift)

## Keyboard

Tab moves in source order through the toolbar J3SearchField (when filterable without inline column filters), the Show numbers J3Switch (when showNumbersToggle is enabled), any actions-slot controls, bulk-bar actions (Apply and Clear selection when enabled rows are selected), the J3ScrollArea viewport when it scrolls, the header select-all J3Checkbox and sortable column header buttons (Enter and Space toggle ascending/descending order and update aria-sort), inline column filters (when columns declare filter), enabled row checkboxes and any interactive controls supplied through the cell slot, and the J3Pagination buttons (Previous, page numbers and Next on fine pointers, or Load more on coarse pointers when pageSize produces more than one page; focus stays on the activated page button across window shifts and moves to the current page when Previous or Next disables). In a windowed table ArrowUp, ArrowDown, PageUp, PageDown, Home and End on a row checkbox move focus through all displayed rows, skipping disabled rows. A focused row stays rendered while it is scrolled out of view, and comes back into view after a sort. Controls inside the table draw a 1 px solid v5 focus ring 3 px inside their edge; pagination buttons draw a 1 px solid v5 focus ring 1 px inside their edge. Disabled rows and their checkboxes are skipped.

## Accessibility

Composes J3Table with client-side searching, inline per-column filtering (J3Select with strict option value matching for option arrays, J3TextField for text filters), Show numbers toggle (visible by default; showNumbersToggle=false hides the switch while showNumbers still sets the numbered column), sortable headers (arrow ↑/↓ placed on the side away from the alignment edge: left of numeric headers, right of text headers, with zero horizontal inset), match highlighting via J3Match (preserving original spelling and accent/case-insensitive word matching), multi-row selection with stable source row identity, an indeterminate header checkbox targeting only enabled filtered rows, a bulk bar reporting the pluralized active enabled selected count with Apply and Clear selection actions (excluding disabled rows while preserving enabled selections hidden by filters), and client-side pagination through J3Pagination (Load more on coarse pointers). A table with more than 200 displayed rows renders only the rows in view plus 4 on each side (overscan), in a scroll region up to 360 px high (height) with a sticky header, spacer rows, stripes by logical row, aria-rowcount and aria-rowindex; virtual=true windows shorter tables and virtual=false turns windowing off. Only read-only tables with stable row IDs are windowed: set rowKey explicitly, even for "id", and give every displayed row a unique, non-empty string or finite number. A table renders all its rows, even with virtual=true, when rowKey is not set, when an ID is missing, non-finite or duplicated, when it uses the cell slot or the stacked layout, and when it, a cell or an ancestor has a contenteditable attribute, the document is in design mode, or it sits in a shadow root. A table that gains one of these while mounted switches to all rows; after a cell slot or editable content it stays that way. A table that is moved into an editable element or a shadow root switches at the next input, scroll or update. Windowed rows keep one height, the tallest measured so far, and their cells stay on one line; rowHeight is the estimate used on the server and until a row is measured. On coarse pointers Load more keeps the scroll position. Browser find, select all and printing only reach rendered rows. measure() reads the geometry again and scrollToIndex() brings a displayed row to the start (default), center, end or nearest edge. Selectable or clickable non-disabled rows lift to v5 hover fill and v5 heading text under hover pointers; plain read-only rows and disabled rows (row.disabled true, aria-disabled="true", disabled checkboxes) keep their rest look under the pointer. Selection follows the provider and defaults to on for content.

## Focus ring

- The toolbar search input (when filterable without inline column filters): no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Show numbers switch: 1 px solid v5 focus red, 2 px outside its edge.
- The bulk apply button (when rows are selected): J3Button's ring.
- The Clear selection button (when rows are selected): J3Button's ring.
- The select-all header checkbox (when selectRows is enabled; focus red while no row is selected): 1 px solid v5 heading, 3 px inside its edge.
- Each sortable column header button: 1 px solid v5 focus red, 3 px inside its edge.
- Each enabled row selection checkbox (when selectRows is enabled; focus red while unchecked): 1 px solid v5 heading, 3 px inside its edge.
- The Next page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.
- The current page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.
- An inactive page button (when paginated): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` | Switch to labelled records on phones and retain sorting and filters. |
| `columns` | `readonly J3TableColumn[]` | No | — | Use key and label for each column. Set numeric for amounts, width for a fixed track or fill on one text column. |
| `columnSet` | `readonly J3TableRow[]` | No | — | Pass the full set of rows to share widths across alternate views. |
| `rows` | `readonly J3TableRow[]` | No | — | Rows of content to show. |
| `rowKey` | `string` | No | — | Property that uniquely identifies each row. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `showNumbers` | `boolean` | No | `false` | Show row numbers. |
| `showNumbersToggle` | `boolean` | No | `true` | Show the toolbar switch that lets readers toggle row numbers. Turn it off to set showNumbers from the application only. |
| `sort` | `J3TableSort` | No | — | Parent value for sort. |
| `selected` | `readonly J3TableRowKey[]` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectRows` | `boolean` | No | `false` | Allow the user to select records. |
| `filterable` | `boolean` | No | `false` | Offer filters above the records. |
| `filters` | `Readonly<Record<string, J3ChoiceValue>>` | No | — | Available filters or current filter values. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `pageSize` | `number` | No | — | Rows to load at a time. |
| `bulkLabel` | `string` | No | — | Label for the command applied to selected rows. |
| `virtual` | `boolean` | No | — | Render only the rows near the visible area: automatic above 200 rows, true for any count, false for never. Needs rowKey with unique IDs and plain read-only cells: no #cell slot and no stack. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `rowHeight` | `number` | No | — | Estimated row height in pixels, used until a row is measured. |
| `overscan` | `number` | No | — | Extra rows rendered above and below the visible ones. The default is 4. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number; highlight: (value: unknown) => unknown }` | Provide custom cell content. |
| `bulk` | `scope: { selected: readonly J3TableRowKey[] }` | Provide custom bulk content. |
| `selectionActions` | `scope: { selected: readonly J3TableRowKey[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |
| `empty` | — | Message shown when there are no records. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:sort` | `sort: J3TableSort` | Write the new value to sort. |
| `update:selected` | `selected: J3TableRowKey[]` | Write the new value to selected. |
| `update:query` | `query: string` | Write the new value to query. |
| `update:filters` | `filters: Record<string, J3ChoiceValue>` | Write the new value to filters. |
| `bulk` | `selected: J3TableRowKey[]` | Emits the selected row identifiers. |
| `retry` | — | Emits the request to retry the operation. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Measure the visible area and rows again after a size change. |
| `scrollToIndex` | `index: number, align?: "start" \| "center" \| "end" \| "nearest"` | `void` | Scroll to a displayed row by zero-based index, with an optional alignment. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-text`
- `--color-v5-zebra`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
