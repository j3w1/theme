# @j3w1/ui 5.7.0 — J3DocumentGallery

Theme 5.7.0 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3documentgallery/)

Browse, filter and multi-select hundreds of documents in grid or list view using virtual scrolling and lazy thumbnails.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentGallery, type J3DocumentGalleryItem, type J3DocumentCardView } from "@j3w1/ui";
import photo from "./assets/carton-photo.svg";
import pdf from "./assets/document-pdf.svg";
import receipt from "./assets/document-receipt.svg";
import sheet from "./assets/document-sheet.svg";
import text from "./assets/document-text.svg";

const documents: readonly J3DocumentGalleryItem[] = [
  { id: "doc-w12", type: "PDF", kind: "wire", title: "W12 · SWIFT transfer acknowledgment", parties: "Alderstone Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 4812", amount: 18400, currency: "USD", status: "ok", statusLabel: "Matched · R12", thumb: pdf, redacted: true, version: "v1", pages: 3 },
  { id: "doc-r12", type: "PNG", kind: "receipt", title: "R12 · Incoming bank credit slip", parties: "Coralbay Sample Bank · Bramblequay Freight Ltd", date: "Dec 14", account: "•••• 9034", amount: 18400, currency: "USD", status: "ok", statusLabel: "Linked to W12", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-w15", type: "PDF", kind: "wire", title: "W15 · Customs prepayment debit advice", parties: "Alderstone Sample Bank · Larkspur Port Clearing", date: "Dec 14", account: "•••• 4812", amount: 9200, currency: "USD", status: "waiting", statusLabel: "Awaiting receipt", thumb: pdf, redacted: true, version: "v1", pages: 2 },
  { id: "doc-st2", type: "JPG", kind: "statement", title: "Bramblequay settlement statement (rev 2)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 13", account: "•••• 4812", amount: 64200, currency: "USD", status: "ok", statusLabel: "Consistent · 4 wires", thumb: receipt, redacted: true, version: "v2" },
  { id: "doc-st1", type: "PNG", kind: "statement", title: "Bramblequay settlement statement (rev 1)", parties: "M. Soto · Bramblequay · Case HL-2026-14", date: "Dec 11", account: "•••• 4812", amount: 63800, currency: "USD", status: "idle", statusLabel: "Superseded by rev 2", supersededBy: "rev 2 (doc-st2)", thumb: receipt, redacted: true, version: "v1" },
  { id: "doc-xl1", type: "XLSX", kind: "sheet", title: "December container goods workbook", parties: "Tallowbox Packaging Co · Case HL-2026-14", date: "Dec 13", account: "•••• 7710", amount: 226350, currency: "CNY", status: "ok", statusLabel: "Goods base confirmed", thumb: sheet, redacted: true, version: "v1" },
  { id: "doc-tx1", type: "TEXT", kind: "note", title: "Supplier payment instruction · Tallowbox", parties: "Tallowbox Packaging Co · R. Chen", date: "Dec 12", account: "•••• 7710", amount: 4320.5, currency: "USD", status: "warning", statusLabel: "Partial · $25 fee", thumb: text, redacted: true, version: "v1" },
  { id: "doc-im1", type: "JPG", kind: "photo", title: "Carton lot HL-14 warehouse intake photo", parties: "North Pier Logistics · Bay 4", date: "Dec 14", account: "•••• 4812", amount: 0, currency: "USD", status: "ok", statusLabel: "42 cartons verified", thumb: photo, redacted: false, version: "v1" },
];

const selected = ref<string[]>(["doc-w12"]);
const view = ref<J3DocumentCardView>("grid");
</script>

<template>
  <J3DocumentGallery
    v-model:selected="selected"
    v-model:view="view"
    :items="documents"
    :height="340"
  />
</template>
```

## Usage

Arrow keys move across cards, Space toggles selection and Enter opens the focused document. Virtual windowing keeps 500+ cards responsive inside J3ScrollArea. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

### Do and don't

- Do: Arrow keys move across cards, Space toggles selection and Enter opens the focused document. Virtual windowing keeps 500+ cards responsive inside J3ScrollArea.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

The virtual grid uses fewer columns. Selection actions wrap as whole controls.

### Anatomy

Filters narrow the collection. Selecting records reveals bulk actions above the grid.

## States

- Grid view · multi-select
- List view
- Loading
- Error

## Keyboard

Tab moves across the filter J3SearchField, Type and Status J3Select triggers, grid/list J3Segmented control, any active bulk selection actions (Compare selected and Clear), the J3ScrollArea viewport when rows overflow, and the rendered document cards. Inside the gallery grid, ArrowLeft, ArrowRight, ArrowUp and ArrowDown move focus across cards while scrolling the viewport; Enter opens the focused document and Space toggles selection.

## Accessibility

Wraps a toolbar (J3SearchField with live match count, Type and Status J3Select filters, and grid/list J3Segmented switcher), an optional polite bulk-action bar (role status showing the selected count, Compare selected disabled until two or more records are chosen, and Clear), a virtualized J3ScrollArea window (border color.v5.data-rule on color.v5.raised with always-visible scrollbar gutter and ResizeObserver column/row calculation supporting 500+ documents), a J3EmptyState when no documents match, and a footer summary inside J3Card. Loading renders a two-line J3Skeleton and error renders J3ErrorState with a Retry button emitting retry. Selection follows the provider and defaults to on for content.

## Focus ring

- The filter search input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Type filter trigger: 1 px solid v5 focus red, 2 px outside its edge.
- The Status filter trigger: 1 px solid v5 focus red, 2 px outside its edge.
- The layout segmented control's one tab stop: 1 px solid v5 focus red, 1 px inside its edge.
- The Compare selected button (when two or more documents are selected): J3Button's ring.
- The Clear selection button (when one or more documents are selected): J3Button's ring.
- The gallery scroll viewport (when rows overflow): J3ScrollArea's ring.
- A rendered document card: 1 px solid v5 focus red, 1 px outside its edge.
- A rendered document card's selection checkbox: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DocumentGalleryItem[]` | No | — | Documents with stable unique ids. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly string[]` | No | — | Ids of selected records. |
| `view` | `"grid" \| "list"` | No | `"grid"` | Choose grid or list. |
| `height` | `number` | No | `420` | Height of the visible area in pixels. |
| `label` | `string` | No | `"Document gallery"` | Visible or accessible name of the control. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `selectionActions` | `scope: { selected: readonly string[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:selected` | `ids: string[]` | Write the new value to selected. |
| `update:view` | `view: J3DocumentCardView` | Write the new value to view. |
| `open` | `item: J3DocumentGalleryItem` | Fires when the user requests open. |
| `bulk` | `payload: J3DocumentGalleryBulkPayload` | Emits an action and selected ids. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-data-rule`
- `--color-v5-line`
- `--color-v5-raised`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
