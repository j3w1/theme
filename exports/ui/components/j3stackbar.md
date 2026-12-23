# @j3w1/ui 5.0.0-alpha.0 — J3StackBar

Theme 5.0.0-alpha.0 · Charts > Comparisons

[Documentation](https://j3w1.github.io/theme/components/j3stackbar/)

Compare parts against one known total in a narrow space.

## Example

```vue
<script setup lang="ts">
import { J3Stack, J3StackBar, type J3StackBarItem } from "@j3w1/ui";

const capacity: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];
</script>

<template>
  <J3Stack>
    <J3StackBar label="Capacity" :items="capacity" :max="100" />
    <J3StackBar label="Capacity" :items="[]" empty="No allocation yet" />
  </J3Stack>
</template>
```

## Usage

Name each part and give it a value. Use the legend buttons to inspect a segment independently of its colour.

### Do and don't

- Do: Keep to 2–5 segments ordered largest or semantic first (red → rose → mint).
- Don't: Don’t split a single bar into 12 tiny unreadable slivers.

### On phones

Tap the labelled key to inspect a category without aiming at a thin segment.

### Anatomy

1. **Segments show** contributions to the total.
2. **Legend** identifies the series.

## States

- Populated
- Empty

## Keyboard

When populated, Tab reaches each legend segment button (a tertiary J3Button) in source order; Enter and Space emit select with that segment's item. Each legend button draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only, never after a mouse press. Empty and loading states add no tab stops.

## Accessibility

Compares parts against one total in a 14 px bar on v5 raised with 4 px gaps and 3 px corners, using the warm-only chart series palette (no blue in chart series; optional item color overrides are restricted to approved v5 series role keys) and exposing role img with an aria-label summarizing every segment. Each segment is paired with a labelled tertiary J3Button in a wrapping legend cluster so inspection never depends on colour or aiming at thin bar segments, and the legend slot lets callers customise each entry. Under forced colours, each segment and legend dot keeps a CanvasText outline and distinct hatched pattern fills so segments stay distinguishable. When items are empty or total zero without a positive max, renders the resting 1 px v5 data-rule hairline track with a tabular "0" total in v5 money-label and a short caption (default "No allocation yet"), never a skeleton pill. loading delegates to a one-line J3Skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

- Each legend segment button (populated): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3StackBarItem[]` | No | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `max` | `number` | No | — | Upper bound of the control. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `legend` | `props: J3StackBarLegendSlotProps` | Labelled key for the displayed series. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3StackBarItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-money-out-fill`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-violet`
- `--density-control-height`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
