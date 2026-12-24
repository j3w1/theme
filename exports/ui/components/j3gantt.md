# @j3w1/ui 5.0.0-alpha.0 — J3Gantt

Theme 5.0.0-alpha.0 · Charts > Schedules

[Documentation](https://j3w1.github.io/theme/components/j3gantt/)

Compare production, loading and shipping windows.

## Example

```vue
<script setup lang="ts">
import { J3Gantt, type J3GanttItem } from "@j3w1/ui";

const tasks: J3GanttItem[] = [
  { label: "Purchase order", start: 0, end: 4, progress: 1, range: "Apr 1–4" },
  { label: "Production", start: 3, end: 14, progress: 0.85, range: "Apr 4–14" },
  { label: "QC inspection", start: 13, end: 16, progress: 0.4, range: "Apr 14–16" },
  { label: "Ocean freight", start: 16, end: 27, progress: 0, range: "Apr 17–27" },
  { label: "Customs + port", start: 26, end: 30, progress: 0, range: "Apr 27–30" },
];
</script>

<template>
  <J3Gantt label="April schedule" :items="tasks" :today="13" :max="30" />
</template>
```

## Usage

Use one scale for every task and mark today once.

### Do and don't

- Do: Compare overlapping windows on a single time scale.
- Don't: Avoid using different start dates for each row.

### On phones

Swipe the schedule horizontally. Sticky task labels keep each bar identifiable.

### Anatomy

Task names align with scheduled windows. Green shows completed work and the vertical marker locates today.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive schedule surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across tasks, announcing label, window and completion in the polite aria-live tooltip; Enter and Space emit select with the active task and its original index; Escape clears the active readout or cancels a pointer drag. On coarse pointers, the schedule wraps in a horizontal J3ScrollArea whose viewport is keyboard-scrollable with a 3 px inset focus ring while task labels stay pinned sticky at the start edge.

## Accessibility

Plots tasks along one shared schedule scale (explicit max or O(n) maximum task end) with v5 rose planned windows, v5 money-in completion fills, an optional v5 heading today marker edged in v5 canvas, a Complete/Planned/Today legend key, and a View as table toggle exposing tasks in J3Table. Inverted start/end pairs normalise safely and completion ratios clamp to 0–100 %. Under forced colours, tracks, planned bars, completion fills and the today line remain distinct in system colours. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive schedule surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The horizontal schedule scroll viewport on coarse pointers (tabindex 0): 1 px solid v5 focus red, 3 px inside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3GanttItem[]` | No | — | Tasks with a label, start, end and optional progress from zero to one. |
| `max` | `number` | No | — | End of the shared time scale. |
| `today` | `number` | No | — | Current position in schedule units. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3GanttItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-muted`
- `--color-v5-rose`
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
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
