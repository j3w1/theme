# @j3w1/ui 5.0.0-alpha.0 — J3Breadcrumbs

Theme 4.0.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3breadcrumbs/)

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "#library" },
  { label: "Gallery", href: "#gallery" },
  { label: "Workboard" },
];
// The middle levels of a deep path collapse into one button; the collapsed levels' menu arrives with J3Menu.
const deep: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#theme" },
  { hidden: [{ label: "Components", href: "#components" }, { label: "Inputs", href: "#inputs" }] },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];
const picked = ref("");
</script>

<template>
  <J3Breadcrumbs :items="trail" @select="picked = typeof $event === 'string' ? $event : $event.label ?? ''" />
  <J3Breadcrumbs :items="deep" />
  <p>{{ picked ? `Opened ${picked}` : "Press a level to open it" }}</p>
</template>
```

## Keyboard

Each level's link is a tab stop, in trail order; plain levels and the current page are not. The collapse button is a tab stop that Enter and Space press. The separators are not focusable.

## Accessibility

A navigation landmark named "Breadcrumb" holding an ordered list, one list item per level; a page with a second trail names it with its own aria-label, which replaces the default. The last item is the current page: plain text with aria-current="page", never a link. A level with an href the link rule allows is a link, else plain text; select fires with the item when a level is pressed. The chevron after every level but the last is a J3Icon, hidden from assistive technology; it ends its level's item, so a wrapped line ends with a chevron, as v1.38's row wraps. An item with hidden (the middle levels of a deep path) renders as the collapse button, named by the item's label or "Show N hidden levels"; the collapsed levels' menu arrives with J3Menu, so until then the button is drawn and named but opens nothing and claims no popup. With an item slot every item renders through the slot and nothing collapses. On a coarse pointer the parent level replaces the trail, as v1.38 does: its link, else a text button that fires select (11.5 px v5.type.font-ui on the trail's 18 px line, v5 muted, no frame); either answers across at least 24 x 24 px through a transparent extension (v1.38's touch reach, with no extra reach in a packed trail). The look is v1.38's final computed cascade, measured in Chromium: one wrapping row, 8 px between items and 4 px between lines, aligned on the text baseline, at 11 px / 18 px (v5.type.font-caption) in the mono face and v5 muted; links in v5 link with no text decoration, underlined instead by v1.38's reading-link strip, one hairline (link-underline-width) of v5 link at 60 % that goes to full v5 link under a hover-capable pointer and on focus, with the link ring on keyboard focus: 1 px solid v5 focus at a 2 px offset; the current page bold in v5 heading; a 10 px chevron in v5 muted. The collapse button is a tertiary icon-only J3Button drawn as v1.38's trail draws it: a 24 px square with no frame, its 18 px three-dot glyph in v5 icon, v5 text at rest, and the v5 selected fill with v5 heading on hover and keyboard focus, with the J3Button ring; a trail with it centres its levels on the button's line. Measured in v1.38's 359 px States cell (Home, Projects, Theme) the trail is 18 px tall and its chevrons 10 x 10 px; the Examples overflow trail is 24 px tall. The trail is chrome, so selection is off unless selectable turns it on.

## Focus ring

- Each level's link: 1 px solid v5 focus red, 2 px outside its edge.
- The collapse button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `items` | `readonly J3BreadcrumbItem[]` | Yes | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `item` | `scope: { item: J3BreadcrumbItem }` |

| Event | Payload |
| --- | --- |
| `select` | `item: J3BreadcrumbItem` |

## Tokens

- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-icon`
- `--color-v5-link`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--link-underline-width`
- `--radius-none`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`
