# @j3w1/ui 5.8.1 — J3Chart

Theme 5.8.1 · Charts > Trends

[Documentation](https://j3w1.github.io/theme/components/j3chart/)

Compare quantities, track trends and explain changes in a total.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Chart, type J3ChartItem } from "@j3w1/ui";

// A null value is a day without a reading; series picks the bar's colour.
const shipped: J3ChartItem[] = [
  { label: "Mon", value: 14, series: 0 },
  { label: "Tue", value: 27, series: 0 },
  { label: "Wed", value: null, series: 0 },
  { label: "Thu", value: 33, series: 0 },
  { label: "Fri", value: 22, series: 0 },
  { label: "Sat", value: 36, series: 0 },
  { label: "Sun", value: 40, series: 1 },
];
const picked = ref("");
function pick(item: J3ChartItem): void {
  picked.value = item !== null && typeof item === "object" && "label" in item ? (item.label ?? "") : "";
}
</script>

<template>
  <J3Chart label="Components shipped per batch" type="bar" :items="shipped" values="all" :height="125" @select="pick" />
  <small v-if="picked" role="status">{{ picked }}</small>
</template>
```

## Usage

Use arrows to inspect marks. Choose View as table for the source values.

### Do and don't

- Do: Label series directly and leave the plot frameless.
- Don't: Avoid blue series, rose-only graphs and decorative borders.
- Don't: Avoid a compact chart for several series unless the text next to it names them.

### On phones

Tap a mark to inspect it. Switch to the table for exact values.

### Anatomy

1. **Plot** shows the series against a quiet grid.
2. **Labels give** values directly.
3. **Crosshair** follows the active sample.

## States

- Populated
- Loading (skeleton)
- Empty

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button) and the interactive chart surface (role slider; a donut exposes role slider only when at least one drawable slice has a nonzero arc), or horizontal bar rows, treemap tiles, and enabled donut legend buttons (slices with zero rendered arc are disabled and skipped) on those variants; when the accessible data table overflows, its scroll region shows the kit scrollbar, takes tabindex 0 and draws a 1 px solid v5 focus ring 2 px inside its edge. ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted marks (or drawable donut slices), announcing each reading in the polite aria-live output; Enter and Space emit select for the active mark and Escape cancels an active drag or cursor. On keyboard focus the core chart and interactive donut SVG surfaces draw a 1 px solid v5 focus ring 2 px inside their edge, special-plot slider surfaces draw it 2 px outside, and hbar/treemap items draw it 1 px inside (Highlight under forced colours), never after a mouse press.

## Accessibility

Renders one shared chart foundation with a warm-only series palette (no blue in chart series; optional item/series color overrides are restricted to approved v5 series role keys), solid bars and lines with round 8 px legend dots (7 px in a donut's legend; hatching and dashes mark a forecast), series numbers in every mode when two series have the same colour, or the two nearly equal reds accent and money-out-fill (on plotted marks and legend entries, plus a compact visible series key on compact grouped, stacked, combo and multi-line charts), and under forced colours SVG patterns on grouped/stacked/waterfall bars, distinct dash patterns and marker shapes (circle, square, diamond, triangle, triangle-down, cross) on multi-line series and matching legend swatches, tabular figures, missing-value dashes, a gauge reading inside the ring (up to 20 characters, wide ones count two) or wrapping below it, with value and detail both in the spoken text, optional forecast caps and utilization tracks, and a View as table toggle exposing variant-specific normalized series data (including OHLC columns for candlestick, Increase/Decrease/Total columns for waterfall, and single-reading gauge data) in an accessible data table. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty data delegates to J3EmptyState. Compact charts omit the header and table toggle across both core and special chart types. On touch, tapping or dragging inspects marks with pointer capture, Escape cancels a drag and suppresses click selection, container resizes mid-drag cancel an active pointer drag without resetting keyboard focus position, and replacing, mutating, or reordering items or entering loading/error mid-drag cancels the active transaction. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive chart surface (role slider): 1 px solid v5 focus red, 2 px inside its edge.
- The accessible data table region, when its content overflows (tabindex 0): 1 px solid v5 focus red, 2 px inside its edge.
- The View as table toggle button: J3Button's ring.
- The special-plot slider surface (multi-line, combo, waterfall, stacked, histogram, candlestick): 1 px solid v5 focus red, 2 px outside its edge.
- A horizontal bar row (hbar): 1 px solid v5 focus red, 1 px inside its edge.
- A treemap tile (treemap): 1 px solid v5 focus red, 1 px inside its edge.
- The interactive donut surface (role slider, when at least one drawable slice exists): 1 px solid v5 focus red, 2 px inside its edge.
- Each enabled donut legend item button (donut): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `type` | `"line" \| "bar" \| "area" \| "forecast" \| "sparkline" \| "scatter" \| "grouped" \| "grouped-bar" \| "donut" \| "treemap" \| "hbar" \| "gauge" \| "multi-line" \| "combo" \| "waterfall" \| "stacked" \| "histogram" \| "candlestick"` | No | `"line"` | Line and forecast cover the entire plot width from first to last point. |
| `max` | `number` | No | — | Upper bound of the control. |
| `forecastFrom` | `number` | No | — | First point drawn as a forecast. |
| `unit` | `string` | No | — | Unit printed beside the value. |
| `height` | `number` | No | — | Also sets a treemap’s height (default 160 px). Tile area follows the value. Keep room between neighbouring targets. |
| `compact` | `boolean` | No | `false` | Draw a small inline chart without the header, table toggle, frame or axis row. |
| `grouped` | `boolean` | No | `false` | Use grouped or type="grouped" with bars or values per category. |
| `series` | `readonly J3ChartSeries[]` | No | — | Give each series a readable label in column order. |
| `values` | `"all" \| "none"` | No | — | On bar and grouped bar charts, all labels every bar and none hides the labels. Omitted, charts that are not compact and have up to 24 bars are labelled unless showValues is false. |
| `showValues` | `boolean` | No | — | Label measured bars. A forecast above the current value draws a soft cap in the series colour. |
| `comparison` | `readonly J3ChartItem[]` | No | — | — |
| `axis` | `boolean` | No | `false` | Draw numeric ticks and the category axis. |
| `track` | `boolean` | No | `false` | Draw a thin row with the item’s track percentage, from 0 to 100. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `detail` | `props: J3ChartDetailSlotProps` | Replace the readout of the active point. Receives item, index and seriesIndex. Gauge charts do not use it. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` | Receive the item, category index and series index. The plot is one continuous pointer target. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-data-rule`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-money-out-fill`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-size-control-height`
- `--v5-size-control-icon-gap`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
