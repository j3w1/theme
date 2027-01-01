# @j3w1/ui 5.7.0 — J3DocumentCard

Theme 5.7.0 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3documentcard/)

Represent one financial or trade document with a redaction-safe thumbnail, type badge, parties, masked account, J3Money and J3Status.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentCard } from "@j3w1/ui";
import thumb from "./assets/document-pdf.svg";

const selected = ref(false);
</script>

<template>
  <J3DocumentCard
    id="doc-w12"
    type="PDF"
    title="W12 · SWIFT transfer acknowledgment"
    parties="Alderstone Sample Bank · Bramblequay Freight Ltd"
    date="Dec 14"
    account="•••• 4812"
    :amount="18400"
    currency="USD"
    status="ok"
    status-label="Matched · R12"
    :thumb="thumb"
    redacted
    :selected="selected"
    @select="selected = !selected"
  />
</template>
```

## Usage

Thumbnails stay redacted by default; reveal is press-and-hold only and never stays toggled on. Superseded versions show which revision replaced them.

### Do and don't

- Do: Thumbnails stay redacted by default; reveal is press-and-hold only and never stays toggled on. Superseded versions show which revision replaced them.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

Hold the eye to reveal a thumbnail. Release to restore redaction.

### Anatomy

The preview holds selection and reveal controls. The title, parties, amount and status identify the record.

## States

- Redacted default · matched
- Selected · awaiting
- Superseded version
- List layout
- Loading

## Keyboard

The card is a tab stop (tabindex 0): Enter emits open and Space emits select. Tab then moves to the corner selection J3Checkbox and, when redacted is true, the press-and-hold reveal J3Button (holding Space or Enter reveals the thumbnail only while held; releasing restores redaction).

## Accessibility

Builds on J3Card to present one financial or trade document in vertical grid or side-by-side list layout. Thumbnails sit on color.v5.raised above a 1 px color.v5.data-rule divider and default to redacted (7 px blur at 42 % brightness); reveal is strictly press-and-hold via pointer capture or key hold and clears on release, blur or pointer cancel so previews never remain unredacted. Unsafe thumbnail URL schemes (such as javascript:, vbscript:, data:text/html, or protocol-relative paths) fall back to a 24 px type icon. Shows a corner J3Checkbox with a visually hidden accessible name, a J3Badge type tag, a bold title and metadata line with J3Match highlighting when query is set, a row-sized J3Money amount with currency code (dimmed neutral when supersededBy is set), and a J3Status footer switching to a warning Superseded revision block when supersededBy is provided. Selected cards fill color.v5.select and hold the visually hidden word "Selected"; loading renders a three-line J3Skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

- The document card: 1 px solid v5 focus red, 1 px outside its edge.
- The selection checkbox: 1 px solid v5 focus red, 1 px outside its edge.
- The press-and-hold reveal button (when redacted): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | No | — | Stable identifier for this record. |
| `type` | `string` | No | `"PDF"` | Document type shown in the corner badge, such as PDF, XLSX or PNG. |
| `title` | `string` | No | `"Document"` | Display name for the record. |
| `parties` | `string` | No | — | Names associated with the document. |
| `date` | `string` | No | — | Date shown with the record. |
| `account` | `string` | No | — | Masked account reference. |
| `amount` | `number` | No | — | Numeric amount in the selected currency. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `status` | `J3StatusState` | No | `"ok"` | Current status of the record. |
| `statusLabel` | `string` | No | — | Text shown beside the status mark. |
| `supersededBy` | `string` | No | — | Reference of the newer revision. |
| `thumb` | `string` | No | — | Source of the preview image. |
| `redacted` | `boolean` | No | `true` | Keep the preview hidden until the reveal control is held. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `view` | `"grid" \| "list"` | No | `"grid"` | Active layout or view. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `selectionActions` | `scope: { selected: readonly string[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `open` | `id: string \| undefined` | Fires when the user requests open. |
| `select` | `id: string \| undefined` | Emits the chosen entry. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-raised`
- `--color-v5-select`
- `--color-v5-subtle`
- `--font-weight-bold`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
