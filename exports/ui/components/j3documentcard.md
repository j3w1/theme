# @j3w1/ui 5.0.0-alpha.0 — J3DocumentCard

Theme 5.0.0-alpha.0 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3documentcard/)

Represent one financial or trade document with a redaction-safe thumbnail, type badge, parties, masked account, J3Money and J3Status.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentCard } from "@j3w1/ui";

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
    redacted
    :selected="selected"
    @select="selected = !selected"
  />
</template>
```

## Usage

Thumbnails stay redacted by default; reveal is press-and-hold only and never stays toggled on. Superseded versions show which revision replaced them.

### On phones

Hold the eye to reveal a thumbnail. Release to restore redaction.

## States

- Redacted default · matched
- Selected · awaiting
- Superseded version
- List layout
- Loading

## Keyboard

The card is a tab stop (tabindex 0): Enter emits open and Space emits select. Tab then moves to the corner selection J3Checkbox and, when redacted is true, the press-and-hold reveal J3Button (holding Space or Enter reveals the thumbnail only while held; releasing restores redaction).

## Accessibility

Builds on J3Card to present one financial or trade document in vertical grid or side-by-side list layout. Thumbnails sit on color.v5.raised above a 1 px color.v5.data-rule (D-073) divider and default to redacted (7 px blur at 42 % brightness); reveal is strictly press-and-hold via pointer capture or key hold and clears on release, blur or pointer cancel so previews never remain unredacted. Unsafe thumbnail URL schemes (such as javascript:, vbscript:, data:text/html, or protocol-relative paths) fall back to a 24 px type icon. Shows a corner J3Checkbox with a visually hidden accessible name, a J3Badge type tag, a bold title and metadata line with J3Match highlighting when query is set, a row-sized J3Money amount with currency code (dimmed neutral when supersededBy is set), and a J3Status footer switching to a warning Superseded revision block when supersededBy is provided. Selected cards fill color.v5.select and set aria-selected true; loading renders a three-line J3Skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

- The document card: 1 px solid v5 focus red, 1 px outside its edge.
- The selection checkbox: 1 px solid v5 focus red, 1 px outside its edge.
- The press-and-hold reveal button (when redacted): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `id` | `string` | No | — |
| `type` | `string` | No | `"PDF"` |
| `title` | `string` | No | `"Document"` |
| `parties` | `string` | No | — |
| `date` | `string` | No | — |
| `account` | `string` | No | — |
| `amount` | `number` | No | — |
| `currency` | `string` | No | `"USD"` |
| `status` | `J3StatusState` | No | `"ok"` |
| `statusLabel` | `string` | No | — |
| `supersededBy` | `string` | No | — |
| `thumb` | `string` | No | — |
| `redacted` | `boolean` | No | `true` |
| `selected` | `boolean` | No | `false` |
| `active` | `boolean` | No | `false` |
| `view` | `"grid" \| "list"` | No | `"grid"` |
| `query` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `open` | `id: string \| undefined` |
| `select` | `id: string \| undefined` |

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
