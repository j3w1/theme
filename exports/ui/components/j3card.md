# @j3w1/ui 5.0.0-alpha.0 — J3Card

Theme 4.0.0 · Layout > Surface

[Documentation](https://j3w1.github.io/theme/components/j3card/)

## Example

```vue
<script setup lang="ts">
import { J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="220">
    <J3Card>
      <template #header><h3>Shipment 4471</h3></template>
      <p>Cleared customs on Friday.</p>
    </J3Card>
    <J3Card href="#shipments">
      <template #header><h3>All shipments</h3></template>
      <p>Open the shipment list.</p>
    </J3Card>
    <J3Card loading>
      <template #header><h3>Delivery</h3></template>
      <p>Loading the delivery window.</p>
    </J3Card>
  </J3Grid>
</template>
```

## Keyboard

A static card adds no tab stop. A link card (href) is one link: Tab to it and press Enter to follow it. Do not put buttons, links or fields inside a link card.

## Accessibility

A section that frames one item: the header slot, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). Its resting frame is 1 px v5 control red on the v5 surface, with v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 card. A static card has no hover. href makes the whole card one link: on hover it lifts to the v5 hover fill with a v5 edge border, and on keyboard focus it shows the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press; leave at least 3 px around it so the ring is never cut off. loading marks the card busy with aria-busy; the loading skeleton waits for J3Skeleton. The footer is a row aligned to the end with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A card inside a card or a panel draws no frame, fill or padding. Use the header slot for the heading; the title, description and actions props of v1.38 come with J3PageHeader and the count with J3Badge. Build kit surfaces such as a balance hero from J3Card rather than a private card style. Selection follows the provider and defaults to on for content.

## Focus ring

- The link card (href): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `compact` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `header` | — |
| `default` | — |
| `footer` | — |

## Tokens

- `--color-v5-control`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-surface`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
