# @j3w1/ui 5.7.0 — J3Timeline

Theme 5.7.0 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3timeline/)

Show a sequence of decisions or a day of scheduled work.

## Example

```vue
<script setup lang="ts">
import { J3Timeline, type J3TimelineItem } from "@j3w1/ui";

const releaseSteps: J3TimelineItem[] = [
  { id: "tokens", label: "Tokens generated", state: "ok", stateLabel: "done", meta: "j3w1 · Mon 11:10" },
  { id: "review", label: "Components in review", state: "review", stateLabel: "in review", meta: "Ana · Tue 14:20" },
  { id: "release", label: "Release 5.0.0", state: "queued", stateLabel: "open", meta: "Scheduled · Fri 16:00" },
];
</script>

<template>
  <J3Timeline progress :items="releaseSteps" current="review" />
</template>
```

## Usage

Use the current item key for the active step. Set start and end as local hours for day lanes.

### Do and don't

- Do: Use the vertical variant for audit logs and the compact stepper for 3–6 linear stages.
- Don't: Don’t crowd more than 6 steps into a horizontal stepper (switch to vertical).

### On phones

Milestone details wrap alongside the rail. Scroll the schedule inside its frame.

### Anatomy

1. **Nodes** mark milestones.
2. **Current step** has a red marker and a bold label.
3. **Connector** shows the sequence.

## States

- Done node
- Current node
- Pending node

## Keyboard

Adds no tab stop of its own. Controls placed inside the #item slot keep their own keyboard order and focus rings.

## Accessibility

Renders an ordered list (ol) of milestones or scheduled work with 13 / 18 px mono typography (rem sizes). The active step matched by current sets aria-current="step" with bold v5 heading text; progress and stepper modes draw 10 px circular progress nodes (money-in ✓ for done, accent dot with a 2 px canvas inner ring for current, hollow edge ring and muted text for pending), horizontal stepper mode connects adjacent steps with 1 px v5 line rules, meta lines render as muted 11 / 16 px rows under the title in a subgrid, and day mode plots bounded 0–24 hour accent bars on 4 px v5 track lanes (aria-hidden). Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3TimelineItem[]` | No | — | Ordered entries to display. |
| `current` | `string \| number` | No | — | Identifier of the current step. |
| `day` | `boolean` | No | `false` | Draw a 24-hour lane for each item from its start and end hours. |
| `progress` | `boolean` | No | `false` | Mark items as done, current or pending. |
| `stepper` | `boolean` | No | `false` | Lay the steps out in a compact horizontal row with connecting lines. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TimelineItem }` | Provide custom item content. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-muted`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
