# @j3w1/ui 5.8.1 — J3Heatmap

Theme 5.8.1 · Charts > Comparisons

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

### Do and don't

- Do: Label days and hours and offer a table.
- Don't: Avoid treating missing activity as a confirmed zero.

### On phones

Tap a cell for its count, or read the same data in the table.

### Anatomy

Weekdays form rows and hours form columns. Inspect a cell for its exact count.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive heatmap surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted cells, announcing each reading in the polite aria-live tooltip; Enter and Space emit select with the active item and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the heatmap with an accessible J3Table.

## Accessibility

Renders an hour-by-weekday activity grid (default 24 columns in column-major order with Mon–Sun row labels and a Low–High gradient scale) or, with calendar true, a 7-column Sun–Sat calendar grid supporting leading blank offset days, positive/negative colour-mix intensity fills on approved v5 roles (money-in, money-out, accent, track, canvas), and masked mode hiding values behind ••••. Under forced colours, cells switch to distinct cross-hatch patterns and borders so intensity never relies on colour alone. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive heatmap surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3HeatmapItem[]` | No | — | Labelled measurements in column order. |
| `columns` | `number` | No | `24` | Number of intervals across the grid. |
| `rowNames` | `readonly string[]` | No | — | Labels for successive rows. |
| `offset` | `number` | No | — | Blank cells before the first day. |
| `calendar` | `boolean` | No | `false` | Lay out dated results by weekday. |
| `masked` | `boolean` | No | `false` | Hide currency values. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3HeatmapItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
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
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-size-control-height`
- `--v5-size-gutter`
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

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
