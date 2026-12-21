# @j3w1/ui 5.0.0-alpha.0 — J3DocsSearch

Theme 5.0.0-alpha.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3docssearch/)

Find an app guide by its name or task.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DocsSearch } from "@j3w1/ui/docs";

const open = ref(false);
const items = [
  { label: "Tokens", group: "Foundations", details: "Colours, typography and spacing" },
  { label: "J3Button", group: "Components", details: "Actions and forms" },
];
</script>

<template>
  <J3DocsSearch v-model:open="open" :items="items" title="Search docs" />
</template>
```

## Usage

Keep the current page open until the reader selects a result.

### On phones

The search palette fills the screen with the query above scrollable results.

## States

- No entries

## Keyboard

Tab reaches the Search trigger button, and Ctrl+K or Cmd+K toggles J3CommandPalette from anywhere on the page. Enter or Space on the trigger opens J3CommandPalette and focuses its search combobox; ArrowUp, ArrowDown and Enter choose a result while Home and End move the query caret, and Escape closes the palette and restores focus to the opener (or the trigger when opened from the document body). The trigger draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Pairs a display: contents wrapper holding a 32 px secondary J3Button trigger (width min(220 px, 100 %), leading search icon, "Search" label and trailing quiet J3Kbd "Ctrl K" cap) with J3CommandPalette for searchable documentation entries. The trigger carries aria-label set to title (default "Search docs"), matching the palette dialog heading. open supports controlled v-model:open or uncontrolled internal state; select forwards the chosen entry while keeping the current page open until the caller navigates. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The Search trigger button (opens J3CommandPalette): J3Button's ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3CommandPaletteItem[]` | No | — |
| `open` | `boolean` | No | — |
| `title` | `string` | No | `"Search docs"` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` |

| Event | Payload |
| --- | --- |
| `update:open` | `open: boolean` |
| `select` | `item: J3CommandPaletteItem` |

## Tokens

- `--v5-size-control-icon-gap`
- `--v5-size-control-padding`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
