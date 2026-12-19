# @j3w1/ui 5.0.0-alpha.0 — J3Card

Theme 4.0.0 · Layout > Surface

[Documentation](https://j3w1.github.io/theme/components/j3card/)

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="220">
    <J3Card title="Shipment 4471">Cleared customs on Friday.</J3Card>
    <J3Card title="All shipments" href="#shipments">Open the shipment list.</J3Card>
    <J3Card title="Delivery" loading>
      <template #actions><J3Button>Show result</J3Button></template>
      Delivery window confirmed.
    </J3Card>
  </J3Grid>
</template>
```

## Keyboard

A static card adds no tab stop. A link card (href) is one link: Tab to it and press Enter to follow it. Do not put buttons, links or fields inside a link card.

## Accessibility

A section that frames one item: its header, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). As in v1.38, a title (or an actions slot) draws the header as a J3PageHeader at level 2: the title as a level 2 heading, the description under it, the actions at the row's end, and the level 2 title line, one device pixel in v5 title-line across the header's bottom edge, 8 px under its text; the header slot replaces that header. Its resting frame is 1 px v5 control red on the v5 surface, with v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 card; its own text is v5 text, regular, 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size. A static card has no hover. href makes the whole card one link: on hover, where the pointer can hover (not on touch), it lifts to the v5 hover fill with a v5 edge border, and on keyboard focus it shows the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press; leave at least 3 px around it so the ring is never cut off. loading marks the card busy with aria-busy and draws v1.38's skeleton in place of the content, a status named Loading (role status), as v1.38's J3Skeleton, which assistive technology lists by that name; whether a screen reader speaks it when loading starts is not verified: three decorative lines, hidden from assistive technology, at 86, 100 and 67 % of the width, 10 px tall pills 7 px apart on the v5 skeleton colour, with one soft band (40 % of the width, peaking at v5 track) sweeping all lines together in 1.6 s, then 0.4 s of rest, for ever; under reduced motion the lines stay still on the base colour. A card that is not loading never shows a skeleton, even with no content. The footer is a row aligned to the end with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A card inside a card or a panel draws no frame, fill or padding. Do not put buttons, links or fields inside a link card. Build kit surfaces such as a balance hero from J3Card rather than a private card style. Not yet ported from v1.38: the count prop, which waits for J3Badge (C3). Selection follows the provider and defaults to on for content.

## Focus ring

- The link card (href): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `description` | `string` | No | — |
| `compact` | `boolean` | No | `false` |
| `href` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `header` | — |
| `actions` | — |
| `default` | — |
| `footer` | — |

## Tokens

- `--color-v5-control`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-skeleton`
- `--color-v5-surface`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-regular`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-10`
