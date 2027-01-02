# @j3w1/ui 5.8.1 — J3DocsSearch

Theme 5.8.1 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3docssearch/)

Find an app guide by its name or task.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DocsSearch } from "@j3w1/ui/docs";

const open = ref(false);
const last = ref("");
const items = [
  { id: "start", label: "Add a shipment", group: "Getting started", icon: "plus" },
  { id: "export", label: "Export the manifest", group: "Guides", icon: "download" },
  { id: "status", label: "Delivery states", group: "Reference", icon: "file" },
];
</script>

<template>
  <J3DocsSearch v-model:open="open" :items="items" title="Search Portlight" @select="last = typeof $event === 'object' ? $event.label ?? '' : String($event)" />
  <small v-if="last" role="status">{{ last }}</small>
</template>
```

## Usage

Keep the current page open until the reader selects a result.

### Styling hooks

A page header sets `--j3-docs-search-height`, the height of the trigger (24 px when unset), `--j3-docs-search-padding-x`, its side padding (the kit's control padding when unset), `--j3-docs-search-key-padding-x`, the side padding of its key hint (5 px when unset), and `--j3-docs-search-icon-color`, the colour of its icon (the kit's icon colour when unset).

### Do and don't

- Do: Keep the current page open until the reader selects a result.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

The search palette fills the screen with the query above scrollable results.

### Anatomy

The search trigger opens the shared command palette. Group captions separate matches.

## States

- No entries

## Keyboard

Tab reaches the Search trigger button, and Ctrl+K or Cmd+K toggles J3CommandPalette from anywhere on the page. Enter or Space on the trigger opens J3CommandPalette and focuses its search combobox; ArrowUp, ArrowDown and Enter choose a result while Home and End move the query caret, and Escape closes the palette and restores focus to the opener (or the trigger when opened from the document body). The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Pairs a display: contents wrapper holding a 24 px secondary J3Button trigger (width min(220 px, 100 %), leading search icon, "Search" label and trailing quiet J3Kbd "Ctrl K" cap) with J3CommandPalette for searchable documentation entries. The trigger is always named "Search Ctrl K", as it reads; title (default "Search docs") names only the palette dialog and its field. open supports controlled v-model:open or uncontrolled internal state; select forwards the chosen entry while keeping the current page open until the caller navigates. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The Search trigger button (opens J3CommandPalette): J3Button's ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3CommandPaletteItem[]` | No | — | Page names, groups, details and ids. |
| `open` | `boolean` | No | — | Parent value for open. |
| `title` | `string` | No | `"Search docs"` | Heading for the content. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `select` | `item: J3CommandPaletteItem` | Returns the chosen page. |

## Tokens

- `--color-v5-rose`
- `--j3-docs-search-height`
- `--j3-docs-search-icon-color`
- `--j3-docs-search-key-padding-x`
- `--j3-docs-search-padding-x`
- `--v5-size-control-height`
- `--v5-size-control-icon-gap`
- `--v5-size-control-padding`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
