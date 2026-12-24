# @j3w1/ui 5.0.0-alpha.0 — J3Funnel

Theme 5.0.0-alpha.0 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3funnel/)

Follow a cohort through successive order stages.

## Example

```vue
<script setup lang="ts">
import { J3Funnel, type J3FunnelItem } from "@j3w1/ui";

const stages: J3FunnelItem[] = [
  { label: "Quoted", value: 240 },
  { label: "Confirmed", value: 186 },
  { label: "Packed", value: 143 },
  { label: "In transit", value: 102 },
  { label: "Delivered", value: 84 },
];
</script>

<template>
  <J3Funnel label="Order pipeline" :items="stages" />
</template>
```

## Usage

Use the same starting group for every stage. Each percentage compares with the first count.

### Do and don't

- Do: Start with a clearly defined cohort.
- Don't: Avoid mixing counts from different cohorts.

### On phones

Tap a stage for its count and share. The label remains beside the bar.

### Anatomy

Each bar compares a stage count with the first stage. The right column shows the share that remains.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive funnel surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across stages, announcing stage name, count and conversion share in the polite aria-live tooltip; Enter and Space emit select with the active stage item and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the funnel with an accessible J3Table.

## Accessibility

Displays centred stage bars scaled against the first stage's cohort count alongside tabular stage totals in v5 heading and conversion percentages in v5 subtle, with each percentage based on the first stage in both the live readout and accessible table. Active stages lift onto v5 hover and highlight their bar in v5 money-in (Highlight under forced colours). Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive funnel surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3FunnelItem[]` | No | — | Stages in process order, each with a label and a count. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3FunnelItem, index: number` | Emits the chosen entry. |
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
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
