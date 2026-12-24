# @j3w1/ui 5.0.0-alpha.0 — J3SheetViewer

Theme 5.0.0-alpha.0 · Documents and media > Viewers

[Documentation](https://j3w1.github.io/theme/components/j3sheetviewer/)

Select cells or entire rows and columns in a read-only workbook.

## Example

```vue
<script setup lang="ts">
import { J3SheetViewer, type J3Sheet } from "@j3w1/ui";

const sheets: readonly J3Sheet[] = [
  {
    name: "Container Goods",
    columns: ["SKU", "Description", "Supplier", "Cartons", "Unit (CNY)", "Total (CNY)", "Status"],
    rows: [
      ["NP-101", "Ceramic mug set 350 ml", "Tallowbox Packaging Co", 14, 420, 5880, "Confirmed"],
      ["NP-102", "Display tray matte black", "Tallowbox Packaging Co", 10, 615, 6150, "Confirmed"],
      ["NP-104", "Shelf bracket steel pair", "Larkspur Port Clearing", 18, 310.5, 5589, "Confirmed"],
      ["NP-108", "Thermal label roll 40 × 20", "North Pier Logistics", 24, 88, 2112, "Confirmed"],
      ["NP-112", "Reinforced export carton", "Tallowbox Packaging Co", 42, 46, 1932, "Checking"],
      ["NP-115", "Moisture silica pack 500 g", "Larkspur Port Clearing", 12, 64, 768, "Confirmed"],
      ["TOTAL", "All 6 line items", "Case HL-2026-14", 120, "—", 22431, "Ready"],
    ],
  },
  {
    name: "FX Splits",
    columns: ["Wire", "Date", "Sent (USD)", "Rate", "Received (CNY)", "Fee (USD)", "Match"],
    rows: [
      ["W12", "Dec 14", 18400, 7.2485, 133372.4, 0, "Matched · R12"],
      ["W14", "Dec 13", 4320.5, 7.241, 31284.74, 25, "Partial · R14"],
      ["W15", "Dec 14", 9200, 7.2485, 66686.2, 0, "Awaiting"],
    ],
  },
];
</script>

<template>
  <J3SheetViewer title="December container goods workbook.xlsx" :sheets="sheets" />
</template>
```

## Usage

Drag to select a range. Shift extends it. Hold Control or Command to add more ranges. Copy the selection into a spreadsheet. Press ? for keyboard shortcuts.

### Do and don't

- Do: Drag to select a range. Shift extends it. Hold Control or Command to add more ranges. Copy the selection into a spreadsheet.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

Tap a cell or hold to reveal range handles. Drag a handle to extend the selection.

### Anatomy

The formula bar names the selected cell. Row numbers and the first column stay visible while scrolling.

## States

- Multi-sheet workbook
- Loading
- Error

## Keyboard

The workbook is one tab stop where spreadsheet keys work: arrow keys move the active cell and Shift extends the selection, Ctrl or Cmd with an arrow goes to the sheet's edge, Home and End go to the first and last column (with Ctrl or Cmd, the first and last cell), Enter and Shift+Enter move down and up, Tab and Shift+Tab move across cells and rows, Ctrl or Cmd+A selects the whole sheet, Ctrl or Cmd+C copies the selection, F toggles full screen, and ? opens or closes the shortcuts sheet, a J3ShortcutsDialog that closes with Escape too and returns focus; while it is open the other keys do nothing. Tab past the last cell or Shift+Tab before the first leaves the grid, and so does Escape followed by Tab once full screen is left. Escape first leaves full screen, else it reduces a wider selection to the active cell. The copy buttons, the ? (Keyboard shortcuts) button, the Full screen button, the scroll viewport when the sheet overflows, and the J3Tabs sheet tabs are further tab stops. Keys pressed with Alt are left to the browser.

## Accessibility

Shows one sheet of a workbook as a read-only table with role grid, named by the sheet, with aria-selected on every cell. The card has role group, takes focus, is named by title, and points aria-activedescendant at the active cell while that cell is drawn. A press selects a cell and a drag a block; Shift extends the selection, Ctrl or Cmd adds a block, a column heading or row number selects its column or row, and the corner selects every cell. On touch a drag scrolls, and a press held for 420 ms shows two 44 px handles that change the selection. The line above the grid shows the active cell's address and value; the line below is a polite status with the count, sum and average. Copied text is tab-separated, holds the unformatted values, starts every line at the selection's first column, and quotes a value that holds a tab, a line break or a quotation mark. The column heading, the row numbers and the first column stay in place while the sheet scrolls. Numbers align right, show 4 decimals under a heading with rate in it and 2 under one with a currency code in brackets; a missing value shows a dash and an empty text stays blank. A sheet of more than 200 rows draws only the rows near the view, on one line each, and states its size with aria-rowcount and aria-rowindex. Selected cells fill color.v5.select and the active cell has a 1 px color.v5.active outline; in forced colours they use Highlight and HighlightText. Loading renders a two-line J3Skeleton, error a J3ErrorState whose button emits retry, and a workbook without sheets a J3EmptyState. The selectable prop sets text selection in the bar, the value line and the state messages; cells are selected as cells, never as text.

## Focus ring

- The workbook, where spreadsheet keys work (the ring moves to -1 px in full screen): 1 px solid v5 focus red, 2 px outside its edge.
- The Copy selection button: J3Button's ring.
- The Copy sheet button: J3Button's ring.
- The ? button, which opens the shortcuts sheet: J3Button's ring.
- The Full screen button: J3Button's ring.
- The grid's scroll viewport (when the sheet overflows): J3ScrollArea's ring.
- The sheet tabs' one tab stop (when the workbook has two or more sheets): 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Workbook"` | Heading for the content. |
| `sheets` | `readonly J3Sheet[]` | No | — | Named sheets containing column labels and rows of values. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `selection: J3SheetSelection` | Returns the sheet name, active cell, raw value and selected ranges. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-strip`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-zebra`
- `--font-weight-bold`
- `--hair`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
