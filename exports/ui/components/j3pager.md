# @j3w1/ui 5.0.0-alpha.0 — J3Pager

Theme 5.0.0-alpha.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3pager/)

Move between neighbouring pages in the reading order.

## Example

```vue
<script setup lang="ts">
import { J3Pager } from "@j3w1/ui/docs";
</script>

<template>
  <J3Pager
    :previous="{ label: 'Getting started', id: 'build-docs-getting-started' }"
    :next="{ label: 'Reference', id: 'build-docs-reference' }"
  />
</template>
```

## Usage

Omit whichever destination is missing at the start or end of a guide.

### On phones

Previous and next destinations keep separate targets and wrap long titles.

## States

- First page
- Last page

## Keyboard

Tab moves across the Previous and Next destination links in source order. Enter follows the link. Each link draws a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Renders a named <nav aria-label="Previous and next page"> in a two-column 12 px grid (collapsing to one column at 600 px and narrower) with Previous aligned to the start and Next aligned to the end. Each card has a 1 px v5 line frame, no fill, 8 12 px padding, a subtle caption direction label, and a v5 text destination title. Hover and press turn the frame v5 active red and the title v5 heading; keyboard focus turns only the title v5 heading and adds the focus ring. A missing end leaves an empty grid spacer at every width. id links to a "#" anchor; href takes any destination the kit's link rule allows (http, https, mailto, anchors, queries and relative paths), and a refused one renders the card as plain text without a link. Selection follows the provider and defaults to on for content.

## Focus ring

- The Previous destination link: 1 px solid v5 focus red, 2 px outside its edge.
- The Next destination link: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `previous` | `J3PagerLink` | No | — |
| `next` | `J3PagerLink` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-active`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
