# @j3w1/ui 5.0.0-alpha.0 — J3Gauge

Theme 5.0.0-alpha.0 · Charts > Status

[Documentation](https://j3w1.github.io/theme/components/j3gauge/)

Compare current usage against a cap or expected pace with a near-white limit marker.

## Example

```vue
<script setup lang="ts">
import { J3Gauge, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Gauge
      label="Weekly compute quota"
      caption="Resets Thu 04:00"
      :value="73"
      :max="100"
      :marker="71"
      marker-label="Now · day 5 of 7"
      pace-warning="At this pace it runs out Wed 22:00"
    />
    <J3Gauge label="Export cap" caption="Limit reached" :value="100" :max="100" :marker="85" />
  </J3Stack>
</template>
```

## Usage

Place label and reset caption on the left, the 6 px bar with its 2 px black-edged marker in the middle, and tabular figures on the right. Pass items to stack aligned meters.

### On phones

The bar moves below the label on narrow cards to keep the reading legible.

## States

- Under pace
- At pace
- Ahead of pace · gold ⚠
- 100% · danger ✕

## Keyboard

The gauge adds no tab stop. It renders read-only meter rows with role meter.

## Accessibility

Displays one or more aligned usage meters in a three-column grid (label and optional caption, 6 px pill bar on v5 track with a 2 px near-white v5 heading limit marker edged in 1 px v5 canvas, and right-aligned tabular reading) that stacks the bar below the label and reading on narrow containers (440 px container or 520 px viewport). Each bar exposes role meter with aria-valuemin 0, aria-valuemax, aria-valuenow clamped to the valid range, aria-label and descriptive aria-valuetext naming usage and expected pace. Ahead-of-pace readings display a polite status banner (role status) with a gold ⚠ glyph and paceWarning text (default "Ahead of expected pace"), and 100 % readings switch the fill and value to v5 danger paired with a hidden ✕ prefix so status never relies on colour alone. Pass items to stack aligned meters, and forecast or marker to place the limit line with an optional markerLabel clamped inside the bar ends. Animations and width transitions stop under prefers-reduced-motion or a provider with motion reduce, and forced colours draw the track, fill and limit marker in system colours. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `value` | `number \| null` | No | — |
| `max` | `number` | No | `100` |
| `label` | `string` | No | — |
| `caption` | `string` | No | — |
| `unit` | `string` | No | `"%"` |
| `valueText` | `string` | No | — |
| `forecast` | `number` | No | — |
| `marker` | `number` | No | — |
| `markerLabel` | `string` | No | — |
| `paceWarning` | `string` | No | — |
| `items` | `readonly J3GaugeItem[]` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--v5-motion-motion-ease`
- `--v5-motion-slow`
- `--v5-size-space-10`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-20`
- `--v5-size-space-6`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3Latency](https://j3w1.github.io/theme/components/j3latency/)
- [J3UptimeBar](https://j3w1.github.io/theme/components/j3uptimebar/)
