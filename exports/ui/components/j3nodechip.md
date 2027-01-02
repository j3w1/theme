# @j3w1/ui 5.8.1 — J3NodeChip

Theme 5.8.1 · Charts > Flows and pipelines

[Documentation](https://j3w1.github.io/theme/components/j3nodechip/)

Identify one role, its model and its current state.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3NodeChip, J3Status } from "@j3w1/ui";

const selected = ref(false);
</script>

<template>
  <J3NodeChip density="compact" state="working" :selected="selected" @select="selected = !selected">
    <template #title>Documentation reviewer</template>
    <template #state><J3Status state="working" /></template>
    <template #time>14:15</template>
    <template #meta>Local preview · high</template>
    <template #counts>2 requests · 4 checks</template>
  </J3NodeChip>
</template>
```

## Usage

Use a stable label. Enter selects a node. The separate state glyph remains visible on a selected node.

### Do and don't

- Do: Use the role as a short secondary label.
- Don't: Do not treat a missing sample as a measured zero.

### On phones

Tap the node to select it. The accessible label retains the full text.

### Anatomy

1. The glyph, title, state, short time, metadata and count slots wrap inside the node. Pan and zoom belong to the containing graph.

## States

- The component has one state; the examples above show it.

## Keyboard

The node chip is a native button (one tab stop standalone, or roving tabindex 0 inside J3Graph). Enter and Space select the node and emit select. Standalone chips draw a 1 px solid v5 focus ring 2 px outside their edge on keyboard focus only (1 px inside inside J3Graph), never after a mouse press.

## Accessibility

Renders a native button with aria-pressed reflecting selected and a quiet 1 px v5 line border (v5 surface in default density, v5 raised in compact density; v5 accent border and hover/message-own fill with bold heading text when selected) pairing a leading decorative role J3Icon in the node's identity colour, bold heading title, top-right J3Status chip so state never relies on colour alone, one line of current activity/metadata, timestamp, and optional real context/token counts shown only when provided. In compact density, lines truncate with ellipsis inside J3Graph and wrap cleanly standalone, while J3Tooltip opens on hover and keyboard focus showing truncated lines and full line text stays in the button's accessible name. Identity colours accept approved v5 role keys, strict single var(--color-v5-...) / var(--j3-...) references, or strictly validated app identity literals parsed purely in JavaScript, lightening weak colours to 3:1 on black for the role icon while keeping the resting card border quiet. Selection follows the provider and defaults to on for content.

## Focus ring

- The standalone node chip button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `title` | `string` | No | — | Heading for the content. |
| `role` | `string` | No | — | Role icon and fallback label shown with this item. |
| `state` | `string` | No | — | Current interaction or workflow state. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `model` | `string` | No | — | Model identifier shown in supporting text. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `counts` | `string \| number` | No | — | Summary counts below the title. |
| `context` | `string \| number` | No | — | Real context usage shown only when provided (never invented). |
| `tokens` | `string \| number` | No | — | Real token usage shown only when provided (never invented). |
| `selected` | `boolean` | No | `false` | Current selection. |
| `density` | `"default" \| "compact"` | No | `"default"` | Compact puts the title and top-right status together, then one activity line and optional real usage counts. |
| `color` | `J3GraphColorRole \| string` | No | — | Identity colour painted on the role icon while the card keeps a quiet border. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `glyph` | `props: J3NodeChipSlotProps` | Provide custom glyph content. |
| `label` | `props: J3NodeChipSlotProps` | Visible or accessible name of the control. |
| `title` | `props: J3NodeChipSlotProps` | Heading for the content. |
| `state` | `props: J3NodeChipSlotProps` | Current interaction or workflow state. |
| `time` | `props: J3NodeChipSlotProps` | Short time displayed with the entry. |
| `meta` | `props: J3NodeChipSlotProps` | Supporting information for the entry. |
| `counts` | `props: J3NodeChipSlotProps` | Summary counts below the title. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Fires when the chip is pressed. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-divider`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-message-own`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-selected`
- `--color-v5-subtle`
- `--color-v5-surface`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Chart](https://j3w1.github.io/theme/components/j3chart/)
- [J3Sparkline](https://j3w1.github.io/theme/components/j3sparkline/)
- [J3StackBar](https://j3w1.github.io/theme/components/j3stackbar/)
- [J3Heatmap](https://j3w1.github.io/theme/components/j3heatmap/)
- [J3Funnel](https://j3w1.github.io/theme/components/j3funnel/)
- [J3Graph](https://j3w1.github.io/theme/components/j3graph/)
- [J3Gantt](https://j3w1.github.io/theme/components/j3gantt/)
- [J3MilestoneTrack](https://j3w1.github.io/theme/components/j3milestonetrack/)
