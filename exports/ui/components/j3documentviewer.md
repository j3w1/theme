# @j3w1/ui 5.0.0-alpha.0 — J3DocumentViewer

Theme 5.0.0-alpha.0 · Documents and media > Viewers

[Documentation](https://j3w1.github.io/theme/components/j3documentviewer/)

Read multi-page PDFs with a thumbnail rail, zoom, drag pan, J3Match search and version compare. Page and zoom stay with the browser history entry.

## Example

```vue
<script lang="ts">
import type { J3DocumentViewerPage } from "@j3w1/ui";

export const pages: readonly J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover & wire summary",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK",
    ref: "CASE HL-2026-14 · REV 2 · DEC 14, 2026",
    blocks: [
      { title: "Parties & accounts", lines: [
        "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
        "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
        "Reference: MT-8821 · Ocean Container Batch HL-Alpha (42 cartons)",
      ] },
      { title: "Amount breakdown", lines: [
        "Container deposit wire (W12): $18,400.00 USD · Matched to Receipt R12",
        "Customs prepayment (W15): $9,200.00 USD · Awaiting beneficiary slip",
        "Total confirmed to date: $64,200.00 USD (FX reference 7.2485 CNY/USD)",
      ] },
    ],
    footer: "Page 1 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 2, label: "Wire MT103 fields & bank stamp",
    header: "ALDERSTONE SAMPLE BANK · OUTGOING WIRE ACKNOWLEDGMENT (W12)",
    ref: "MT103-8821 · VALUE DATE DEC 14, 2026",
    blocks: [
      { title: "SWIFT field extract", lines: [
        ":20: Sender Reference: HL20261214-W12",
        ":32A: Value Date / Currency / Amount: Dec 14 · USD 18,400.00",
        ":50K: Ordering Customer: NORTH PIER TRADING LLC · ACCT •••• 4812",
        ":59: Beneficiary: BRAMBLEQUAY FREIGHT LTD · ACCT •••• 9034",
        ":71A: Details of Charges: OUR (sender covers lifting fee)",
      ] },
      { title: "Verification check", lines: [
        "Beneficiary credit confirmed 14:08 local time (Receipt RCPT-4409).",
        "Zero variance between wire debit and credited settlement.",
      ] },
    ],
    footer: "Page 2 of 3 · Invented sample document · j3w1/theme 5.0",
  },
  {
    page: 3, label: "Container manifest & sign-off",
    header: "NORTH PIER LOGISTICS · PACKING & CLEARANCE ANNEX",
    ref: "MANIFEST HL-14 · 42 CARTONS · 1,480 KG",
    blocks: [
      { title: "Carton lot summary", lines: [
        "Lot A (Cartons 01–24): Ceramic display ware · Tallowbox Packaging Co",
        "Lot B (Cartons 25–42): Retail shelving hardware · Larkspur Port Clearing",
        "Inspection note: Seals intact at Bay 4 intake check, 14:02.",
      ] },
      { title: "Sign-off", lines: [
        "Prepared by: M. Soto · Reviewed by: D. Paredes · Status: Ready for dispatch",
      ] },
    ],
    footer: "Page 3 of 3 · Invented sample document · j3w1/theme 5.0",
  },
];

export const earlierPages: readonly J3DocumentViewerPage[] = [
  {
    page: 1, label: "Settlement cover (rev 1 · superseded)",
    header: "BRAMBLEQUAY FREIGHT LTD · COMMERCIAL SETTLEMENT PACK (REV 1)",
    ref: "CASE HL-2026-14 · REV 1 · DEC 11, 2026 · SUPERSEDED",
    blocks: [
      { title: "Parties & accounts", lines: [
        "Sender: North Pier Trading LLC · Alderstone Sample Bank · Acct •••• 4812",
        "Beneficiary: Bramblequay Freight Ltd · Coralbay Sample Bank · Acct •••• 9034",
        "Reference: MT-8821 · Ocean Container Batch HL-Alpha (40 cartons)",
      ] },
      { title: "Amount breakdown (rev 1)", lines: [
        "Container deposit wire (W12): $18,000.00 USD (updated +$400 in rev 2)",
        "Customs prepayment (W15): $9,200.00 USD · Pending",
        "Total stated in rev 1: $63,800.00 USD",
      ] },
    ],
    footer: "Page 1 of 3 · Superseded draft · j3w1/theme 5.0",
  },
  pages[1],
  pages[2],
];
</script>

<script setup lang="ts">
import { J3DocumentViewer } from "@j3w1/ui";
</script>

<template>
  <J3DocumentViewer
    doc-id="doc-w12"
    title="W12 · Commercial settlement pack.pdf"
    :pages="pages"
    :compare-pages="earlierPages"
  />
</template>
```

## Usage

Renders offline vector pages with a selectable text layer and local PDF download. Press ? for shortcuts.

### Do and don't

- Do: Renders offline vector pages with a selectable text layer and local PDF download. Press ? for shortcuts.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

Pinch or double-tap to zoom. Pan after zooming and release to settle the page.

### Anatomy

Page previews navigate the document. The toolbar controls zoom, search and comparison.

## States

- Ready · multi-page PDF
- Loading
- Error

## Keyboard

Tab moves through the bar's buttons in source order, then, while Find is on, the J3SearchField with its Prev and Next buttons, then the page thumbnails and any overflowing scroll viewport. With focus anywhere in the viewer except a text field: ArrowRight or PageDown shows the next page and ArrowLeft or PageUp the previous one, moving focus to the viewer itself; + or = zooms in and - zooms out by 25 points; 0 returns to 100 %; 1 switches between 100 % and the page's own 520 px size, or 200 % when they are the same; R rotates by 90 degrees; F turns full screen on or off; C turns the comparison on or off when comparePages has pages; ? opens or closes the shortcuts sheet, a J3ShortcutsDialog that closes with Escape too and returns focus, and while it is open the other keys do nothing. Keys held with Ctrl, Command or Alt keep their browser meaning. In full screen Tab stays inside the viewer, Escape leaves, and focus returns to the control that opened it.

## Accessibility

Draws the pages the app passes as real, selectable text inside a J3Card that is a section named by title, with no PDF engine: readPdfPages from the optional @j3w1/ui/documents entry turns a PDF into such pages. A bar shows the title, the page count (role status) and the tools; thumbnail buttons mark the current page with aria-pressed and aria-current; pressed tools and thumbnails fill color.v5.select. Bars, rail and page background use color.v5.raised with 1 px color.v5.data-rule lines (D-073), and the search bar uses color.v5.strip and the page sheet color.v5.document-page (D-084). Zoom runs from 25 to 800 %: Ctrl or Command with the wheel zooms around the pointer, two fingers pinch, a double click or double tap switches between 100 % and the page's own size, and above 100 % a drag moves the page while its text cannot be selected. Changing the page returns to 100 % without rotation. Find marks matches with J3Match, goes to the first page that matches and reports the match in a status line. Comparison shows both versions side by side, or stacked at 720 px and below, and scrolls them together; a page the earlier version lacks shows an inline J3EmptyState. With docId the page and zoom are kept in the history entry, a ?doc=&page=&zoom= link opens them, and Copy link is offered. Download PDF saves the pages' text as a plain PDF in which characters outside Western European text print as ?; Print document prints the whole browser page. The ? button, named Keyboard shortcuts, opens the sheet, which lists C only when comparePages has pages. Full screen covers the page in place. Loading shows a two-line J3Skeleton with aria-busy, error shows J3ErrorState with Retry, and a document without pages shows the J3EmptyState card, each centred in the frame. Forced colours draw pressed buttons in Highlight. Selection follows the provider and defaults to on for content.

## Focus ring

- The Previous page button (when not on the first page): J3Button's ring.
- The Next page button (when not on the last page): J3Button's ring.
- The Zoom out button: J3Button's ring.
- The Zoom in button: J3Button's ring.
- The 1:1 button: J3Button's ring.
- The Fit button: J3Button's ring.
- The Rotate 90 degrees button: J3Button's ring.
- The Compare versions button (when comparePages has pages): J3Button's ring.
- The Copy page text button: J3Button's ring.
- The Copy link button (when docId is set): J3Button's ring.
- The Download PDF button: J3Button's ring.
- The Print document button: J3Button's ring.
- The ? button, which opens the shortcuts sheet: J3Button's ring.
- The Full screen button, which reads Exit in full screen: J3Button's ring.
- The search field (when Find is on): no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The previous match button (when Find has matches): J3Button's ring.
- The next match button (when Find has matches): J3Button's ring.
- The search field's Clear button (when it has text): 1 px solid v5 focus red, 1 px inside its edge.
- The Find text in document button: J3Button's ring.
- The thumbnail list's scroll viewport (when it overflows): J3ScrollArea's ring.
- The current page's thumbnail button: J3Button's ring.
- The first page's thumbnail button: J3Button's ring.
- The last page's thumbnail button: J3Button's ring.
- A page's scroll viewport (when the page overflows): J3ScrollArea's ring.
- The Retry button (in the error state): 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `docId` | `string` | No | — | Stable id for the page and zoom history. |
| `title` | `string` | No | `"Document"` | Heading for the content. |
| `pages` | `readonly J3DocumentViewerPage[]` | No | — | Ordered pages with a heading and selectable text blocks. |
| `comparePages` | `readonly J3DocumentViewerPage[]` | No | — | Earlier pages shown alongside the current document. |
| `initialPage` | `number` | No | `1` | Page to show when no position has been saved. |
| `initialZoom` | `number` | No | `100` | Starting zoom percentage. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `page-change` | `page: number` | Fires when the user requests page change. |
| `zoom-change` | `zoom: number` | Fires when the user requests zoom change. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-bright`
- `--color-v5-data-rule`
- `--color-v5-document-page`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-strip`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-20`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
