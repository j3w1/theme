# @j3w1/ui 5.0.0-alpha.0 — J3MilestoneTrack

Theme 5.0.0-alpha.0 · Charts > Schedules

[Documentation](https://j3w1.github.io/theme/components/j3milestonetrack/)

Trace a shipment from supplier pickup to delivery.

## Example

```vue
<script setup lang="ts">
import { J3MilestoneTrack, type J3MilestoneTrackItem } from "@j3w1/ui";

const stops: J3MilestoneTrackItem[] = [
  { label: "Factory · Shenzhen", planned: "Apr 04", actual: "Apr 04", state: "ok" },
  { label: "Port · Yantian", planned: "Apr 07", actual: "Apr 08", delay: 1, state: "warning" },
  { label: "Vessel · MSC Alma", planned: "Apr 09", actual: "Apr 10", delay: 1, state: "warning" },
  { label: "Port · Callao", planned: "Apr 28", eta: "Apr 30", delay: 2, state: "warning" },
  { label: "Warehouse · Lima", planned: "May 02", eta: "May 04", delay: 2, state: "idle" },
];
</script>

<template>
  <J3MilestoneTrack label="Container route" :items="stops" />
</template>
```

## Usage

Keep the planned date beside the actual date or ETA. Include the delay in days.

### Do and don't

- Do: Keep planned dates when an ETA changes.
- Don't: Avoid calling an estimate an arrival.

### On phones

Tap a stop to compare the planned date with arrival or delay.

### Anatomy

Each stop pairs its original date with a confirmed arrival or the latest estimate.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive milestone track surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across stops, announcing stop name, arrival or ETA, planned date and delay in the polite aria-live tooltip; Enter and Space emit select with the active stop and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the rows with an accessible J3Table.

## Accessibility

Lists shipment stops with a plain J3Status glyph and word (Arrived when actual is set, else ETA), bold v5 heading stop name, planned date in v5 subtle, actual or ETA date, and signed delay counts in v5 money-out so schedule slippage never relies on colour alone. Narrow containers below 280 px reflow the status chip cleanly onto its own row without horizontal overflow. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive milestone track surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3MilestoneTrackItem[]` | No | — | Stops with a planned date, an actual date or estimate, and a delay in days. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3MilestoneTrackItem, index: number` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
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
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3NodeChip](https://j3w1.github.io/theme/components/j3nodechip/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
