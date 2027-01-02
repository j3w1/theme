# @j3w1/ui 5.8.1 — J3Gauge

Theme 5.8.1 · Charts > Status

[Documentation](https://j3w1.github.io/theme/components/j3gauge/)

Show used or remaining quota against a cap, reset countdown and freshness.

## Example

```vue
<script setup lang="ts">
import { J3Gauge } from "@j3w1/ui";
</script>

<template>
  <J3Gauge
    label="Weekly compute quota"
    caption="Resets Thu 04:00"
    :value="73"
    :max="100"
    unit="%"
    :marker="71"
    marker-label="Now · day 5 of 7"
    pace-warning="At this pace it runs out Wed 22:00"
  />
</template>
```

## Usage

Place the label and reset countdown on the left, the dark-red bar in the middle and tabular figures on the right. Switch Used and Remaining in the header.

### Do and don't

- Do: Label the reset time and the expected pace.
- Don't: Avoid using the same mark for a target and the current reading.

### On phones

The bar moves below the label on narrow cards while the header toggle wraps cleanly.

### Anatomy

1. **Bar** measures usage against the limit.
2. **Marker** shows the target or expected pace.
3. **Value** gives the exact reading.

## States

- Under pace
- At pace
- Ahead of pace · gold ⚠
- 100% · danger ✕
- Tone · ok ✓
- Tone · warn ⚠
- Tone · danger ✕

## Keyboard

The gauge adds no tab stop. It renders read-only meter rows with role meter.

## Accessibility

Displays one or more aligned usage meters in a three-column grid (label and optional caption, 6 px pill bar on v5 track with a 2 px near-white v5 heading limit marker edged in 1 px v5 canvas, and right-aligned tabular reading) that stacks the bar below the label and reading on narrow containers (440 px container or 520 px viewport). Each bar exposes role meter with aria-valuemin 0, aria-valuemax, aria-valuenow clamped to the valid range, aria-label and descriptive aria-valuetext naming usage and expected pace. Ahead-of-pace readings display a polite status banner (role status) with a gold ⚠ glyph and paceWarning text (default "Ahead of expected pace"), and 100 % readings switch the fill to v5 danger and highlight the caption and reading on v5 red-solid with v5 status-danger ink paired with a hidden ✕ prefix so status never relies on colour alone. An optional tone (ok, warn or danger) on the gauge or per item colours the fill and reading with existing v5 status tokens (green, gold or danger, with danger highlighting the caption and reading on v5 red-solid with v5 status-danger ink), pairs it with a matching hidden glyph (✓, ⚠ or ✕), and appends the spoken state (good, warning or danger) to aria-valuetext while leaving the default look unchanged when omitted. Pass items to stack aligned meters, and forecast or marker to place the limit line with an optional markerLabel clamped inside the bar ends. Animations and width transitions stop under prefers-reduced-motion or a provider with motion reduce, and forced colours draw the track, fill and limit marker in system colours. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` | No | — | Current value to display. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `caption` | `string` | No | — | Short supporting text. |
| `resetAt` | `string \| number \| Date \| null` | No | — | — |
| `updatedAt` | `string \| number \| Date \| null` | No | — | — |
| `now` | `string \| number \| Date` | No | — | — |
| `unavailable` | `string` | No | — | — |
| `mode` | `"used" \| "remaining"` | No | `"used"` | — |
| `modeToggle` | `boolean` | No | `false` | — |
| `refreshable` | `boolean` | No | `false` | — |
| `refreshing` | `boolean` | No | `false` | — |
| `unit` | `string` | No | `"%"` | Unit printed beside the value. |
| `valueText` | `string` | No | — | Text shown instead of the automatic reading. |
| `forecast` | `number` | No | — | Expected future reading. |
| `marker` | `number` | No | — | Position of the reference mark. |
| `markerLabel` | `string` | No | — | Caption describing the reference mark. |
| `paceWarning` | `string` | No | — | Warning shown when usage exceeds the expected pace. |
| `tone` | `"ok" \| "warn" \| "danger"` | No | — | Optional status tone (ok, warn or danger) for the bar and reading, paired with a glyph and spoken state. |
| `items` | `readonly J3GaugeItem[]` | No | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload |
| --- | --- |
| `update:mode` | `mode: J3GaugeMode` |
| `refresh` | — |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-red-solid`
- `--color-v5-status-danger`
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
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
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
