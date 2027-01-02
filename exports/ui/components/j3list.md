# @j3w1/ui 5.8.1 — J3List

Theme 5.8.1 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3list/)

Render a short collection with one empty state.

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
    style="max-width: 340px"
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

## Usage

Give items a stable ID. Use custom rows when needed, or a virtual list for large fixed-height collections.

### Do and don't

- Do: Switch to virtual mode when rendering hundreds of rows.
- Don't: Don’t apply row hover highlights to static read-only lists.

### On phones

Use the handle to reorder a sortable list. The row itself remains available for scrolling.

### Anatomy

1. **Rows** keep one primary value per item.
2. **Empty state** replaces the list when there are no matches.

## States

- Clickable hover (#0d0707 lift)
- Current / selected
- Disabled (38%)

## Keyboard

A non-sortable list adds no tab stop of its own; interactive rows provide their own tab stops. When sortable is true, each item begins with a tertiary J3Button reorder grip (tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge): ArrowUp and ArrowDown move the item immediately (clamped to bounds, preserving focus on the moved item's grip across keyed items and in-place mutations), Space or Enter grabs and drops an item while ArrowUp and ArrowDown move the highlighted drop target and Escape (or blur) cancels without emitting, Escape also cancels an active pointer drag, and polite aria-live status announcements report grab, move, drop and cancel actions.

## Accessibility

Renders a short vertical collection of rows (skipping sparse array holes cleanly), delegating its default empty state to J3EmptyState (title from empty prop or "No items", replaceable via the empty slot). When neither default nor item slot is provided, each item renders as a J3ListRow keyed by id, key, or index and emits select on activation. Rows inside J3List take 26 px min-height, 4 / 8 px padding (12 px end padding inside a J3ScrollArea with a gutter), 12 / 18 px mono text (rem sizes), no resting row dividers, v5 hover lift on clickable rows, bold v5 heading text and v5 bright leading icons on active rows, and 38 % opacity with a 1 px v5 disabled border, not-allowed cursor, and no hover lift on disabled rows. Sortable rows highlight the drop target with v5 selected fill (Highlight/HighlightText with matching grip and focus-ring contrast under forced colours) and cancel an active pointer drag cleanly—releasing pointer capture—if items mutate externally mid-drag. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements. Selection follows the provider (forwarded to default rows and empty state) and defaults to on for content.

## Focus ring

- The reorder grip (when sortable): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly unknown[]` | No | — | Ordered entries to display. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `sortable` | `boolean` | No | `false` | Show reorder handles. Drag or use the arrow keys to move a row. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `itemKey` | `(item: unknown, index: number) => string \| number` | No | — | — |
| `holdOrder` | `boolean` | No | `false` | — |
| `initialLimit` | `number` | No | — | — |
| `limitStep` | `number` | No | — | — |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `item` | `scope: { item: unknown; index: number }` | Provide custom item content. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: unknown` | Emits the chosen entry. |
| `update:items` | `items: unknown[]` | Write the new value to items. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |
| `reorder` | `payload: { from: number; to: number; items: unknown[] }` | Emits the original index, target index and ordered items. |

## Tokens

- `--color-v5-disabled-border`
- `--color-v5-divider`
- `--color-v5-heading`
- `--color-v5-rose`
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
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
