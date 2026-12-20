# @j3w1/ui 5.0.0-alpha.0 — J3Sparkline

Theme 5.0.0-alpha.0 · Charts > Trends

[Documentation](https://j3w1.github.io/theme/components/j3sparkline/)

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

## Keyboard

The sparkline surface (role slider) is one tab stop. ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across samples with polite aria-live readouts, and Enter or Space emits select. Keyboard focus draws a 1 px solid v5 focus ring 2 px inside its edge (Highlight under forced colours), never after a mouse press.

## Accessibility

Compact inline trend chart delegating to J3Chart in compact mode (170 px max width, 44 px plot height) for line or bar sparklines with warm series tokens and empty-state delegation to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive sparkline surface (role slider): 1 px solid v5 focus red, 2 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3ChartItem[]` | No | — |
| `label` | `string` | No | — |
| `type` | `"line" \| "bar"` | No | `"line"` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3ChartItem, index: number, seriesIndex: number` |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-money-out-fill`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
- `--font-weight-regular`
- `--radius-none`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
