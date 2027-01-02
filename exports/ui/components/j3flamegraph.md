# @j3w1/ui 5.8.1 — J3FlameGraph

Theme 5.8.1 · Charts > Schedules

[Documentation](https://j3w1.github.io/theme/components/j3flamegraph/)

Show which worker or tool call used a run's time.

## Example

```vue
<script setup lang="ts">
import { J3FlameGraph, type J3FlameGraphItem } from "@j3w1/ui";

const spans: J3FlameGraphItem[] = [
  { id: "run", label: "Deliver #1182", worker: "coordinator", start: 0, end: 12400, state: "ok", detail: "Full run" },
  { id: "scout", parentId: "run", label: "Inspect records", worker: "scout-fast", start: 200, end: 2400, state: "ok" },
  { id: "build", parentId: "run", label: "Implement component", worker: "build-fast", start: 2500, end: 8900, state: "ok" },
  { id: "write", parentId: "build", label: "Write Vue & CSS", worker: "build-fast", start: 2700, end: 6800, state: "ok" },
  { id: "gen", parentId: "build", label: "Regenerate exports", worker: "build-fast", start: 6900, end: 8700, state: "merged" },
  { id: "review", parentId: "run", label: "Independent review", worker: "review-fast", start: 9100, end: 12200, state: "review" },
  { id: "ci", parentId: "run", label: "Hosted CI checks", worker: "github-ci", start: 11200, end: null, state: "working", detail: "In progress" },
  { id: "merge", parentId: "run", label: "Merge gate", worker: "coordinator", start: null, end: null, state: "queued" },
];
</script>

<template>
  <J3FlameGraph label="Run time breakdown" :items="spans" />
</template>
```

## Usage

Plot recorded step durations by depth, zoom into any span, and list steps with missing timing explicitly as Not recorded.

### Do and don't

- Do: Show only recorded timings and mark missing start or end values as Not recorded.
- Do: Use zoom and the table toggle so narrow spans stay readable.
- Don't: Avoid inventing durations for in-progress or untimed steps.
- Don't: Avoid coloured frames or side lines on span bars.

### On phones

Swipe the flame graph horizontally on touch screens, or switch to the table view for compact scanning.

### Anatomy

Depth lanes alternate on true black with a shared time ruler above, a live span readout below, and an explicit Timing not recorded list when any step lacks timing.

## States

- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button, the Reset zoom button when zoomed, the active flame-graph bar (roving tabindex with a 1 px solid v5 focus ring offset 2 px outward), and any unrecorded-timing step rows. ArrowLeft and ArrowRight move between visible spans; ArrowUp moves to the parent span or row above; ArrowDown moves to the first child span or row below; Home and End jump to the first and last visible spans; Enter and Space zoom into the active timed span and emit select and zoom; Escape resets zoom. Switching to View as table replaces the flame graph with an accessible J3Table.

## Accessibility

Plots recorded run steps across alternating depth lanes on a true-black canvas with approved status tones, uniform quiet frames (no coloured side lines), a time axis ruler, a polite aria-live readout, and a View as table toggle exposing every step in J3Table. Steps whose start, end or duration are missing are listed separately as Not recorded and never invented. Reduced motion disables zoom and hover transitions and stills the working status indicator. Under forced colours, bars, zoomed state and focus rings remain distinct in system colours. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

## Focus ring

- The active flame graph bar (roving tabindex button): 1 px solid v5 focus red, 2 px outside its edge.
- The horizontal flame graph scroll viewport on coarse pointers (tabindex 0): 1 px solid v5 focus red, 3 px inside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3FlameGraphItem[]` | No | — | Run steps with optional parentId or depth, start, end or duration, worker, status and detail. Missing timing is shown as Not recorded and never invented. |
| `unit` | `"ms" \| "s"` | No | `"ms"` | Unit for start, end and duration numbers (ms or s). |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3FlameGraphItem, index: number` | Emits the chosen entry. |
| `zoom` | `item: J3FlameGraphItem \| null, index: number \| null` | Emits the image or zoom request. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-hairline`
- `--color-v5-header-separator`
- `--color-v5-heading`
- `--color-v5-hint`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-status-attention`
- `--color-v5-status-danger`
- `--color-v5-status-info`
- `--color-v5-status-merged`
- `--color-v5-status-ok`
- `--color-v5-status-quiet`
- `--color-v5-status-warn`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-motion-motion-fast`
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

- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
- [J3Timeline](https://j3w1.github.io/theme/components/j3timeline/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
