# @j3w1/ui 5.0.0-alpha.0 — J3Chart

Theme 5.0.0-alpha.0 · Charts > Trends

[Documentation](https://j3w1.github.io/theme/components/j3chart/)

## Example

```vue
<script setup lang="ts">
import { J3Chart, J3Stack, type J3ChartItem } from "@j3w1/ui";

const orders: J3ChartItem[] = [
  { label: "Mon", value: 14 },
  { label: "Tue", value: 27 },
  { label: "Wed", value: null },
  { label: "Thu", value: 33 },
  { label: "Fri", value: 22 },
  { label: "Sat", value: 36 },
  { label: "Sun", value: 40, series: 1 },
];
</script>

<template>
  <J3Stack>
    <J3Chart label="Daily orders" type="bar" :items="orders" :height="130" />
    <J3Chart label="Weekly trend" type="line" :items="[8, 13, 12, 24, 15, 17, 22]" axis />
  </J3Stack>
</template>
```

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button) and the chart surface (role slider). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted marks, announcing each reading in the polite aria-live output; Enter and Space emit select for the active mark. On keyboard focus the chart surface draws a 1 px solid v5 focus ring 2 px inside its edge (Highlight under forced colours), never after a mouse press.

## Accessibility

Renders one shared chart foundation with a warm-only series palette (no blue in chart series), tabular figures, missing-value dashes, optional forecast caps and utilization tracks, and a View as table toggle exposing the plotted series in an accessible data table with column headers and right-aligned numeric cells. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty data delegates to J3EmptyState. Compact charts omit the header and table toggle. On touch, tapping or dragging inspects marks with pointer capture and Escape cancels a drag. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive chart surface (role slider): 1 px solid v5 focus red, 2 px inside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — |
| `label` | `string` | No | — |
| `type` | `"line" \| "bar" \| "area" \| "forecast" \| "sparkline" \| "scatter" \| "grouped" \| "grouped-bar" \| "donut" \| "treemap" \| "hbar" \| "gauge" \| "multi-line" \| "combo" \| "waterfall" \| "stacked" \| "histogram" \| "candlestick" \| "heatmap" \| "gantt"` | No | `"line"` |
| `max` | `number` | No | — |
| `forecastFrom` | `number` | No | — |
| `unit` | `string` | No | — |
| `height` | `number` | No | — |
| `compact` | `boolean` | No | `false` |
| `grouped` | `boolean` | No | `false` |
| `series` | `readonly J3ChartSeries[]` | No | — |
| `values` | `"all" \| "none"` | No | — |
| `showValues` | `boolean` | No | — |
| `axis` | `boolean` | No | `false` |
| `track` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `detail` | `props: J3ChartDetailSlotProps` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` |
| `retry` | — |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-raised`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-regular`
- `--radius-none`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
