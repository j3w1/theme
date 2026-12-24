# @j3w1/ui 5.0.0-alpha.0 — J3Latency

Theme 5.0.0-alpha.0 · Charts > Status

[Documentation](https://j3w1.github.io/theme/components/j3latency/)

Combine a current response time with recent samples.

## Example

```vue
<script setup lang="ts">
import { J3Latency } from "@j3w1/ui";
</script>

<template>
  <J3Latency
    label="Sync API"
    :value="148"
    :max="500"
    :items="[122, 135, 181, 115, 152, 142, 148]"
    style="width: fit-content"
  />
</template>
```

## Usage

Values are milliseconds. Use a fixed scale when comparing several connections and name each endpoint.

### Do and don't

- Do: Include the unit beside the measurement.
- Don't: Do not treat a missing sample as a measured zero.

### On phones

The value includes its unit. The meter adapts to the width of its panel.

### Anatomy

1. **Reading** reports the delay.
2. **Tone** and label identify the connection state.

## States

- The component has one state; the examples above show it.

## Keyboard

When items contains at least one finite sample, Tab reaches the compact sparkline slider surface (role slider), which supports ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, Enter, Space and Escape and draws a 1 px solid v5 focus ring 2 px inside its edge on keyboard focus only, never after a mouse press. When items is absent or has no finite sample, the sparkline is omitted and the component adds no tab stop.

## Accessibility

Combines a J3Gauge millisecond meter (unit " ms", default max 500, default label "Latency") with an optional compact J3Chart sparkline labelled dynamically by sample count ("Last N samples", e.g. "Last 7 samples") in a wrapping flex container with 8 px gaps and 11.5 px UI typography. When items is absent or contains no finite sample, the sparkline is omitted so no empty or unfocusable chart region is exposed. Values include their ms unit, and the meter and sparkline adapt cleanly to narrow panels without horizontal overflow. Selection follows the provider, defaults to on for content, and forwards to both inner components.

## Focus ring

- The recent-samples sparkline surface (when items contains at least one finite sample): 1 px solid v5 focus red, 2 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` | No | — | Current value to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `max` | `number` | No | `500` | Upper bound of the control. |
| `items` | `readonly J3ChartItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-text`
- `--v5-size-gap`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
