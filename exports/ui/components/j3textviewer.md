# @j3w1/ui 5.0.0-alpha.0 — J3TextViewer

Theme 5.0.0-alpha.0 · Documents and media > Viewers

[Documentation](https://j3w1.github.io/theme/components/j3textviewer/)

Read plain-text notices, payment instructions and transcripts with line numbers, wrap toggle, J3Match search and full-screen focus trap.

## Example

```vue
<script setup lang="ts">
import { J3TextViewer } from "@j3w1/ui";

const text = [
  "SUPPLIER PAYMENT INSTRUCTION · CASE HL-2026-14",
  "Date: Dec 12, 2026 · 16:40 local time",
  "Supplier: Tallowbox Packaging Co (contact: R. Chen)",
  "Invoice: INV-SP-441 · Carton printing & export box balance",
  "------------------------------------------------------------",
  "Beneficiary Bank: East Bay Bank · Branch 042",
  "Account (masked): •••• 7710",
  "Amount due: $4,320.50 USD",
  "Expected intermediary lifting fee: $25.00 USD",
  "------------------------------------------------------------",
  "Verification log:",
  '1. Verified invoice line count against workbook sheet "Container Goods".',
  "2. Wire W14 initiated Dec 13 via Alderstone Sample Bank (MT103-8910).",
  "3. Receipt R14 credited $4,295.50 USD — flagged Partial ($25.00 fee).",
].join("\n");
</script>

<template>
  <J3TextViewer title="tallowbox-payment-instruction.txt" :text="text" />
</template>
```

## Usage

Press W to toggle wrapping, + or − to resize text, F for full screen and ? for keyboard shortcuts.

### Do and don't

- Do: Press W to toggle wrapping, + or − to resize text, F for full screen and ? for keyboard shortcuts.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

Wrap long lines for reading or swipe the text area to inspect unwrapped lines.

### Anatomy

Search and wrapping sit above the text. Line numbers keep their place when a line wraps.

## States

- Wrapped with line numbers
- Loading
- Empty
- Error

## Keyboard

The viewer is a tab stop. While it or a control inside it other than the search input has focus, W switches wrapping, + (or =) and - change the text size by 1 px from 10 to 18 px, F opens or leaves full screen, and ? opens or closes the shortcuts sheet, a J3ShortcutsDialog that closes with Escape too and returns focus; while it is open the other keys do nothing. Keys pressed with Ctrl, Alt or Meta stay with the browser. Tab then moves through the Find in text input, its clear button while it holds a query, the Wrap, Lines, Copy text, ? (Keyboard shortcuts) and Full screen buttons, and the text's scroll viewport when the text overflows, where the arrow keys, Page Up, Page Down, Home and End scroll. In full screen Tab stays inside the viewer, Escape leaves it, and focus returns to where it was.

## Accessibility

A J3Card section, named by title while text is shown, with no padding: a header bar on v5 raised with a 1 px v5 data-rule under it, then a 240 px J3ScrollArea on v5 raised named after the title. The bar holds a 14 px file icon, the bold title, the line count, a J3SearchField, and tertiary J3Buttons for Wrap and Full screen (aria-pressed, filled v5 select while on), Lines (No lines while the numbers are hidden), a J3CopyButton that copies the whole text and a ? button named Keyboard shortcuts that opens the sheet. The text is mono in v5 text colour, 12 px at first and set in rem, so it follows the reader's text size; line numbers are v5 subtle, hidden from assistive technology and left out of a selection. Wrapped lines keep their spaces and blank lines keep their height; unwrapped text scrolls both ways. A query marks its words with J3Match in every line that holds all of them, across case and accents, tints those lines with 10 % v5 gold and shows how many lines match; text is always rendered as text, never as HTML. A text of more than 500 lines draws only the lines near the viewport: it becomes a list whose items carry aria-setsize and aria-posinset, and the browser's own find and select-all reach only the drawn lines, while the search field and Copy text cover the whole text. loading shows a four-line J3Skeleton, error a J3ErrorState whose Retry button emits retry, and a missing or empty text a J3EmptyState, each centred in a taller frame; loading wins over error and error over the text. Full screen covers the page at z-index 1200 without the frame. The keyboard focus ring is 1 px v5 focus red, 2 px outside the edge and 1 px inside it in full screen. In forced colours a matching line gets a 1 px Highlight outline and a switched-on button a Highlight border. The viewer adds no motion of its own. Selection follows the provider and defaults to on for content.

## Focus ring

- The viewer, whose keys work while it or a control inside it has focus (the ring moves 1 px inside the edge in full screen): 1 px solid v5 focus red, 2 px outside its edge.
- The Find in text input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The Wrap button: J3Button's ring.
- The Lines button: J3Button's ring.
- The Copy text button: J3Button's ring.
- The ? button, which opens the shortcuts sheet: J3Button's ring.
- The Full screen button (Exit in full screen): J3Button's ring.
- The text's scroll viewport (when the text overflows): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Text file"` | Heading for the content. |
| `text` | `string` | No | — | Text to display. |
| `lineNumbers` | `boolean` | No | `true` | Show line numbers beside the content. |
| `wrap` | `boolean` | No | `true` | Allow content to continue on another line. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-raised`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
