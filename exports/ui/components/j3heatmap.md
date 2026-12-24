# @j3w1/ui 5.0.0-alpha.0 — J3Heatmap

Theme 5.0.0-alpha.0 · Charts > Comparisons

[Documentation](https://j3w1.github.io/theme/components/j3heatmap/)

Compare activity by hour and weekday.

## Example

```vue
<script setup lang="ts">
import { J3Heatmap, type J3HeatmapItem } from "@j3w1/ui";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// One entry per weekday and hour: work days peak in the early afternoon.
const activity: J3HeatmapItem[] = Array.from({ length: 7 * 24 }, (_, index) => {
  const day = index % 7;
  const hour = Math.floor(index / 7);
  const daylight = Math.max(0.08, Math.sin(((hour - 6) * Math.PI) / 15));
  return {
    label: `${days[day]} ${String(hour).padStart(2, "0")}:00`,
    value: Math.round((day < 5 ? 28 : 9) * daylight * (0.35 + ((index * 13) % 23) / 30)),
  };
});
</script>

<template>
  <J3Heatmap label="Deploys by hour" :items="activity" :columns="24" />
</template>
```

## Usage

Read the time on the top axis. Inspect a square for its exact count.

### On phones

Tap a cell for its count, or read the same data in the table.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive heatmap surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted cells, announcing each reading in the polite aria-live tooltip; Enter and Space emit select with the active item and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the heatmap with an accessible J3Table.

## Accessibility

Renders an hour-by-weekday activity grid (default 24 columns in column-major order with Mon–Sun row labels and a Low–High gradient scale) or, with calendar true, a 7-column Sun–Sat calendar grid supporting leading blank offset days, positive/negative colour-mix intensity fills on approved v5 roles (money-in, money-out, rose, track, canvas), and masked mode hiding values behind ••••. Under forced colours, cells switch to distinct cross-hatch patterns and borders so intensity never relies on colour alone. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive heatmap surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3HeatmapItem[]` | No | — |
| `columns` | `number` | No | `24` |
| `rowNames` | `readonly string[]` | No | — |
| `offset` | `number` | No | — |
| `calendar` | `boolean` | No | `false` |
| `masked` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3HeatmapItem, index: number` |
| `retry` | — |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
