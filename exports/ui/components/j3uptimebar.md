# @j3w1/ui 5.0.0-alpha.0 — J3UptimeBar

Theme 5.0.0-alpha.0 · Charts > Status

[Documentation](https://j3w1.github.io/theme/components/j3uptimebar/)

Scan recent service checks for interruptions.

## Example

```vue
<script setup lang="ts">
import { J3UptimeBar, type J3UptimeBarItem } from "@j3w1/ui";

const checks: J3UptimeBarItem[] = Array.from({ length: 36 }, (_, index) => ({
  label: `Check #${index + 1}`,
  state: index === 14 ? "down" : index === 15 || index === 28 ? "degraded" : "up",
  value: index === 14 ? 0 : index === 15 ? 410 : 120 + (index % 5) * 14,
}));
</script>

<template>
  <J3UptimeBar label="Dispatch API · last 36 checks" :items="checks" />
</template>
```

## Usage

Keep checks in time order and use View as table for exact response times.

### On phones

Tap a check for status and response time. The table gives a larger reading surface.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive uptime history surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across checks, announcing check label, state and response time in the polite aria-live tooltip; Enter and Space emit select with the active check and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the bars with an accessible J3Table.

## Accessibility

Shows chronological service checks as variable-height bars (100 % height in v5 money-in for up, 70 % in v5 violet for degraded, 40 % in v5 money-out for down, and v5 line for unknown) paired with a dynamic state legend, first/last window labels and overall healthy percentage so status never relies on colour alone. Under forced colours, each state uses distinct fill, hatch, border width and dotted border styling. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive uptime history surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `items` | `readonly J3UptimeBarItem[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `item: J3UptimeBarItem, index: number` |
| `retry` | — |

## Tokens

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
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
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

- [J3Gauge](https://j3w1.github.io/theme/components/j3gauge/)
- [J3Latency](https://j3w1.github.io/theme/components/j3latency/)
