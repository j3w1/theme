# @j3w1/ui 5.8.1 — J3Card

Theme 5.8.1 · Layout > Surface

[Documentation](https://j3w1.github.io/theme/components/j3card/)

Separate a small, self-contained summary from its surroundings.

## Example

```vue
<script setup lang="ts">
import { J3Card, J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="200">
    <J3Card title="Static card (no hover)">Holds grouped information or a J3Stat strip without pretending to be clickable.</J3Card>
    <J3Card title="Clickable card" href="#main">Open the Components index</J3Card>
  </J3Grid>
</template>
```

## Usage

Use the raised card for a short summary. Static cards have no hover effect. Put actions inside the card. Use J3Panel for fixed-height scrolling content.

### Do and don't

- Do: Reserve hover tint strictly for clickable cards.
- Don't: Don’t put buttons inside a clickable card wrapper (nested interactive elements).

### On phones

Allow the title and actions to wrap before compressing the body.

### Anatomy

1. **Heading** identifies the record.
2. **Body holds** its summary.
3. **Footer groups** actions for this record.

## States

- Static (no hover)
- Clickable hover (#0d0707 lift)
- Clickable focus
- Loading skeleton

## Keyboard

A static card adds no tab stop. A link card (href) is one link: Tab to it and press Enter to follow it. Do not put buttons, links or fields inside a link card.

## Accessibility

A section that frames one item: its header, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). A title (or an actions slot) draws the header as a J3PageHeader at level 2: the title as a level 2 heading, the description under it, any count as a J3Badge beside it, the actions at the row's end, and the level 2 title line, one device pixel in v5 title-line across the header's bottom edge, 8 px under its text; the header slot replaces that header. Its resting frame is 1 px v5 control red on the v5 surface, with v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow; its own text is v5 text, regular, 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size. A static card has no hover. href makes the whole card one link: on hover, where the pointer can hover (not on touch), it lifts to the v5 hover fill with a v5 edge border, and on keyboard focus it shows the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press; leave at least 3 px around it so the ring is never cut off. An address the kit's link rule refuses, such as javascript:, leaves a static card without a link. loading marks the card busy with aria-busy and draws a three-line J3Skeleton in place of the content, a status named Loading (role status) which assistive technology lists by that name; whether a screen reader speaks it when loading starts is not verified: three decorative lines at 86, 100 and 67 % of the width, 10 px tall pills 7 px apart on the v5 skeleton colour, with one soft band (40 % of the width, peaking at v5 track) sweeping all lines together in 1.6 s, then 0.4 s of rest, for ever; under reduced motion the lines stay still on the base colour. A card that is not loading never shows a skeleton, even with no content. The footer is a row aligned to the end with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A card inside a card or a panel draws no frame, fill or padding. Do not put buttons, links or fields inside a link card. Build kit surfaces such as a balance hero from J3Card rather than a private card style. Selection follows the provider and defaults to on for content.

## Focus ring

- The link card (href): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `href` | `string` | No | — | Destination opened on activation. A refused address, such as javascript:, leaves a plain card without a link. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## Tokens

- `--color-v5-active`
- `--color-v5-control`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-surface`
- `--color-v5-text`
- `--font-weight-regular`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
