# @j3w1/ui 5.8.1 — J3Stat

Theme 5.8.1 · Data display > Values

[Documentation](https://j3w1.github.io/theme/components/j3stat/)

Give one high-priority number a label and a short qualifier.

## Example

```vue
<script setup lang="ts">
import { J3Grid, J3Sparkline, J3Stat } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="150">
    <J3Stat framed class="beside" label="Render p95" value="14.2 ms" detail="▼ 12% vs last week">
      <J3Sparkline class="trend" label="Render p95 trend" :items="[9, 12, 10, 13, 11.5, 13.6, 14.2]" />
    </J3Stat>
    <J3Stat framed label="Bundle gzip" value="41.2 KB" detail="68% of 60 KB budget" />
  </J3Grid>
</template>

<style scoped>
.beside {
  position: relative;
  min-height: 72px;
}
.trend {
  position: absolute;
  top: 50%;
  right: var(--v5-size-space-12);
  /* Leaves the value its place in a narrow card. */
  width: min(120px, calc(100% - 118px));
  transform: translateY(-50%);
}
.trend :deep(> figcaption) {
  position: absolute;
  white-space: nowrap;
  clip-path: inset(50%);
}
</style>
```

## Usage

Put the unit or time period next to the value. Keep comparisons in a chart or table.

### Do and don't

- Do: Keep value concise with unit and signed delta.
- Don't: Don’t colour a bare number green or red without + / − or ▲ / ▼.

### On phones

The value stays with its label. Place multiple metrics in a wrapping grid.

### Anatomy

1. **Label** names the metric. A status also adds its symbol.
2. **Value** follows the status tone when one is set.
3. **Change keeps** its own gain or loss colour.

## States

- Loaded
- Loading skeleton
- Error

## Keyboard

The stat block adds no tab stop. Interactive content placed in the default slot keeps its own keyboard order.

## Accessibility

Pairs one metric label with a bold tabular figure and an optional qualifier or trailing slot content. When status is set (warn maps to warning, fail maps to failed), the label renders a J3Status with both glyph and word and propagates the status tone to the figure; without status, tone tints the figure (ok v5 green, warn v5 gold, danger v5 danger, info v5 status-info, quiet v5 muted, default v5 text). Passing currency with a finite numeric value delegates formatting and spoken text to J3Money (default kind neutral); otherwise finite numbers format with comma grouping and a true minus sign. detail highlights gain prefixes (+, ↑, ▲) in v5 money-in green and loss prefixes (−, ↓, ▼ or a leading hyphen) in v5 money-out red without relying on colour alone. error exposes role alert with a 14 px warning J3Icon beside the message in place of the figure (and an active-red border when framed), and loading sets aria-busy true with a two-line J3Skeleton placeholder. Framed cards sit on v5 canvas with a 1 px v5 line border and 12 px padding. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `value` | `string \| number` | No | — | Current value to display. |
| `detail` | `string` | No | — | Secondary text for this record. |
| `change` | `string` | No | — | — |
| `changeTone` | `"gain" \| "loss" \| "neutral"` | No | — | — |
| `comparison` | `string` | No | — | — |
| `animate` | `boolean` | No | `false` | — |
| `tone` | `"normal" \| "heading" \| "ok" \| "warn" \| "danger" \| "info" \| "quiet" \| "online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "fail" \| "down"` | No | — | Semantic colour treatment. |
| `status` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | — | Use ok, warn, fail or working for a leading glyph and matching label and value. |
| `currency` | `string` | No | — | Format a numeric value as a neutral currency amount. |
| `moneyKind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — | Use in or out to mark a movement. |
| `framed` | `boolean` | No | `false` | Opt into a standalone frame. Nested cards supply their own. |
| `error` | `string` | No | — | Display the supplied error message. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-status-info`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
