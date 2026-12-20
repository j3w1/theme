# @j3w1/ui 5.0.0-alpha.0 — J3List

Theme 4.0.0 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3list/)

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Icon, J3List, J3ListRow } from "@j3w1/ui";

interface ProfileItem {
  id: string;
  label: string;
  meta?: string;
  locked?: boolean;
}

const profiles = ref<ProfileItem[]>([
  { id: "default", label: "default", meta: "the profile in use" },
  { id: "extended", label: "extended", meta: "two more colours" },
  { id: "high-contrast", label: "high-contrast" },
  { id: "print", label: "print", locked: true },
]);
const selected = ref("default");
</script>

<template>
  <J3List
    :items="profiles"
    sortable
    @update:items="(next) => { profiles = next as ProfileItem[]; }"
  >
    <template #item="{ item }">
      <J3ListRow
        :title="(item as ProfileItem).label"
        :meta="(item as ProfileItem).meta"
        interactive
        :disabled="Boolean((item as ProfileItem).locked)"
        :active="selected === (item as ProfileItem).label"
        @activate="selected = (item as ProfileItem).label"
      >
        <template #leading>
          <J3Icon :name="(item as ProfileItem).locked ? 'lock' : 'file'" />
        </template>
      </J3ListRow>
    </template>
  </J3List>
</template>
```

## Keyboard

A non-sortable list adds no tab stop of its own; interactive rows provide their own tab stops. When sortable is true, each item begins with a tertiary J3Button reorder grip (tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge): ArrowUp moves the item up one slot, ArrowDown moves it down one slot (clamped to bounds, preserving focus on the moved item's grip), and Escape cancels an active pointer drag.

## Accessibility

Renders a short vertical collection of rows with one empty state (default "No items", replaceable via empty prop or empty slot). When neither default nor item slot is provided, each item renders as a J3ListRow keyed by id, key, or index and emits select on activation. Rows inside J3List take 26 px min-height, 4 / 8 px padding (12 px end padding inside a J3ScrollArea with a gutter), 12 / 18 px mono text (D-061 rem product), no resting row dividers, v5 hover lift on clickable rows, bold v5 heading text and v5 bright leading icons on active rows, and 38 % opacity with a 1 px v5 disabled border, not-allowed cursor, and no hover lift on disabled rows (A31). Sortable rows highlight the drop target with v5 selected fill. Selection follows the provider (forwarded to default rows) and defaults to on for content.

## Focus ring

- The reorder grip (when sortable): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly unknown[]` | No | — |
| `empty` | `string` | No | — |
| `sortable` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `item` | `scope: { item: unknown; index: number }` |
| `empty` | — |

| Event | Payload |
| --- | --- |
| `select` | `item: unknown` |
| `update:items` | `items: unknown[]` |
| `reorder` | `payload: { from: number; to: number; items: unknown[] }` |

## Tokens

- `--color-v5-disabled-border`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-text`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`
