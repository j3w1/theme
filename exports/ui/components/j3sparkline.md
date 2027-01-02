# @j3w1/ui 5.8.1 — J3Sparkline

Theme 5.8.1 · Charts > Trends

[Documentation](https://j3w1.github.io/theme/components/j3sparkline/)

Add a short trend beside a summary.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Sparkline } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Sparkline label="Orders" type="bar" :items="[4, 8, 6, 10, 13, 5, 7, 12, 8, 13, 9, 13, 14, 15]" />
    <J3Sparkline label="Latency" :items="[7, 11, 10, 6, 9, 8, 10, 9, 8, 9, 7, 3, 6, 9]" />
  </J3Cluster>
</template>
```

## Usage

Name the metric and retain its current value nearby. Use J3Chart when the reader needs every category label.

### Do and don't

- Do: Place the trend beside its latest value.
- Don't: Do not treat a missing sample as a measured zero.

### On phones

The compact trend stays next to its value and scales to the containing row.

### Anatomy

1. **Line** shows the direction of change.
2. **A gap** indicates a missing observation.

## States

- Resting (populated line or bar)
- Inspected (focused, hovered, or tapped readout)
- Loading (skeleton)
- Error (with Retry)
- Empty

## Keyboard

The sparkline surface (role slider) is one tab stop. ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across samples with polite aria-live readouts, Enter or Space emits select, and Escape cancels an active drag or cursor. Keyboard focus draws a 1 px solid v5 focus ring 2 px inside its edge (Highlight under forced colours), never after a mouse press.

## Accessibility

Compact inline trend chart delegating to J3Chart in compact mode (170 px max width, 44 px plot height) for line or bar sparklines with warm approved v5 series roles (optional color prop and item overrides restricted to approved v5 role keys; arbitrary CSS colours ignored), single-point resting markers, overflow-safe negative/non-finite handling, forced-colors legibility, and state delegation to J3Skeleton (loading), J3ErrorState (error with Retry forwarding retry), and J3EmptyState (empty). Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive sparkline surface (role slider): 1 px solid v5 focus red, 2 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `type` | `"line" \| "bar" \| "area"` | No | `"line"` | Choose line or bar. Use the arrows to inspect a dense series. |
| `full` | `boolean` | No | `false` | — |
| `color` | `J3ChartColorRole` | No | — | Theme colour role of the line or bars. Other CSS colours are ignored. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-money-out-fill`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-text`
- `--color-v5-violet`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-type-font-caption`
- `--v5-type-font-panel`

## Related

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
