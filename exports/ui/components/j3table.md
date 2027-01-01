# @j3w1/ui 5.7.0 — J3Table

Theme 5.7.0 · Data display > Tables

[Documentation](https://j3w1.github.io/theme/components/j3table/)

Present compact data in a stable reading order.

## Example

```vue
<script setup lang="ts">
import { J3Status, J3Table, type J3StatusState, type J3TableColumn } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];
const rows: { id: string; city: string; boxes: number; state: J3StatusState }[] = [
  { id: "R14", city: "Arequipa", boxes: 18, state: "working" },
  { id: "R15", city: "Lima", boxes: 6, state: "review" },
  { id: "R16", city: "Cusco", boxes: 25, state: "failed" },
  { id: "R17", city: "Piura", boxes: 12, state: "ok" },
  { id: "R18", city: "Tacna", boxes: 4, state: "queued" },
  { id: "R19", city: "Iquitos", boxes: 16, state: "idle" },
  { id: "R20", city: "Trujillo", boxes: 9, state: "working" },
  { id: "R21", city: "Chiclayo", boxes: 21, state: "ok" },
];
const tables = [
  { title: "Today’s pickups", label: "Today", rows: rows.slice(0, 4) },
  { title: "Weekly dispatches", label: "This week", rows },
];
</script>

<template>
  <div class="tables">
    <div v-for="table in tables" :key="table.label" class="table">
      <h4>{{ table.title }}</h4>
      <J3Table :label="table.label" :columns="columns" :rows="table.rows">
        <template #cell="{ column, value }">
          <J3Status v-if="typeof column === 'object' && column.key === 'state'" size="sm" :state="value as J3StatusState" />
          <template v-else>{{ value }}</template>
        </template>
      </J3Table>
    </div>
  </div>
</template>

<style scoped>
.tables,
.table {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-16);
}
.table {
  gap: var(--v5-size-space-8);
}
h4 {
  margin: 0;
  color: var(--color-v5-heading);
  font: 700 var(--v5-type-font-h4) / var(--v5-type-leading-heading) var(--v5-type-mono);
}
</style>
```

## Usage

Keep numbers flush right. Alternate the row fill for tables with six or more records. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

### Do and don't

- Do: Set fill on the description column. Share columnSet across tabs.
- Don't: Avoid splitting short names across lines.

### On phones

Choose stacked rows for short records or scroll a wide table with the first column pinned.

### Anatomy

1. **Header** carries a single inset divider.
2. **Rows** use a subtle alternating fill in long tables. Numbers align on the right.

## States

- Static rows (no hover fill)

## Keyboard

Adds no row tab stops of its own. When columns overflow horizontally, its J3ScrollArea viewport is one tab stop scrolled natively with arrow keys, Page Up, Page Down, Home and End (drawing J3ScrollArea's 1 px focus ring 3 px inside its edge). Interactive controls placed inside header, filter or cell slots keep their own keyboard order and draw a 1 px solid v5 focus ring 3 px inside their edge (v5 heading on a red-filled button, a pressed J3TimePicker day, a checked checkbox and a switch that is on). When error is set, the J3ErrorState Retry button is reachable by Tab.

## Accessibility

Renders a semantic HTML table inside a horizontal J3ScrollArea named by label (default "Table" on the scroll region, "Data" on the table) with caption-tone 11 px headers (scope col) over a 1 px v5 structure rule and one-device-pixel v5 header-separator hairlines centred between header cells (brightening to v5 structure on sortable hover). Short tables (under 6 body rows) separate rows with a 1 px v5 hairline (none after the last row); tables with 6 or more body rows switch to v5 zebra stripes on even rows. Static J3Table rows never take a hover fill. Numeric columns align right with tabular figures; money columns (money true or key "amount" with finite numbers) render through J3Money, keeping neutral kinds (bill, credit, fee, charge, loan, refund) neutral even when a row also sets direction. One designated flexible column (explicit fill, else the last non-numeric, non-money, un-widthed text column) absorbs remaining space, and columnSet renders an aria-hidden inert collapsed sizing tbody so column widths stay steady across tabs and filters. The first column pins sticky on horizontal scroll, and stack switches coarse-pointer views to stacked label/value cards via data-column labels. loading renders a role status synchronized two-row skeleton grid (static under reduced motion), error renders J3ErrorState with Retry, and empty rows render a spanning empty cell. Selected rows expose aria-selected="true" on v5 selected fill and disabled rows expose aria-disabled="true" at 38 % opacity. Selection follows the provider and defaults to on for content.

## Focus ring

- Its horizontal scroll area viewport, when columns overflow (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `stack` | `boolean` | No | `false` | Show column labels beside the values of each record on phones. |
| `columns` | `readonly J3TableColumn[]` | No | — | Use key and label for each column. Set numeric for amounts, width for a fixed track or fill on one text column. |
| `columnSet` | `readonly J3TableRow[]` | No | — | Pass the full set of rows to share widths across alternate views. |
| `rows` | `readonly J3TableRow[]` | No | — | Rows of content to show. |
| `rowKey` | `string` | No | `"id"` | Property that uniquely identifies each row. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `showNumbers` | `boolean` | No | `false` | Show row numbers. |
| `selected` | `readonly J3TableRowKey[]` | No | — | Current selection. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header` | `scope: { column: J3TableColumn }` | Provide custom header content. |
| `filters` | — | Extra header rows below the column names. |
| `cell` | `scope: { row: J3TableRow; column: J3TableColumn; value: unknown; index: number }` | Provide custom cell content. |
| `row` | `scope: { row: J3TableRow; index: number }` | Provide custom row content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly J3TableRowKey[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `update:selected` | `selected: J3TableRowKey[]` | Write the new value to selected. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-skeleton`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-zebra`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
