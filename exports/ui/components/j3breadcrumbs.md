# @j3w1/ui 5.0.0-alpha.0 — J3Breadcrumbs

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3breadcrumbs/)

Show the path to the current page and let people return to a parent.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Breadcrumbs, type J3BreadcrumbItem } from "@j3w1/ui";

// The two middle levels collapse into one "…" button with a menu of them.
const trail: J3BreadcrumbItem[] = [
  { label: "Library", href: "#usage" },
  { hidden: [{ label: "Gallery", href: "#examples" }, { label: "Boards", href: "#api" }] },
  { label: "Workboard" },
];
const picked = ref("");
</script>

<template>
  <J3Breadcrumbs :items="trail" @select="picked = typeof $event === 'string' ? $event : $event.label ?? ''" />
  <p>{{ picked ? `Opened ${picked}` : "Press a level to open it" }}</p>
</template>
```

## Usage

Give ancestors an href. Leave the current item without a link and expose it as the current page.

### Do and don't

- Do: Collapse middle crumbs cleanly on deep paths.
- Don't: Don’t turn breadcrumbs into a primary app navigation bar.

### On phones

The parent link replaces the full trail on narrow screens.

### Anatomy

1. **Ancestors** link to broader views.
2. **Current item** names the page.

## States

- Default trail
- Focused link

## Keyboard

Each level's link is a tab stop, in trail order, and so is the "…" button of collapsed levels; plain levels and the current page are not. Enter, Space or Down on that button opens its menu on the first level and Up on the last; the arrow keys, Home and End move, Enter follows, and Escape closes it and returns to the button. On a coarse pointer the parent link or button is the one tab stop, and Enter (or Space on a parent button) activates it. The separators are not focusable.

## Accessibility

A navigation landmark named "Breadcrumb" holding an ordered list, one list item per level; a page with a second trail names it with its own aria-label, which replaces the default. The last item is the current page: plain text with aria-current="page", never a link. A level with an href the link rule allows is a link, else plain text; select fires with the item when a level is pressed (modified clicks on a link stay native). Items also accept a vue-router to location without importing vue-router: when the app installs $router (globalProperties.$router), a level with to renders an anchor whose href comes from router.resolve(to).href, and a plain unmodified left click prevents the default and calls router.push(to) while modified clicks stay native; href wins when both href and to are given, and without a router an item with href, or with only a safe string to, renders a plain anchor, while an item whose only destination is a location object falls back (plain text on a fine pointer, parent button on a coarse pointer) with a development warning. External http or https links open in a new tab with rel="noopener noreferrer", append an inline aria-hidden 1em arrow spaced by v5.size.link-icon-gap (0.25em) with the underline shortened before the arrow (keeping the stroked SVG in forced colours and preserving the coarse-pointer ::after 24 x 24 px touch reach), and include visually hidden " (opens in a new tab)" text inside the anchor so custom item slots keep their accessible name. The chevron after every level but the last is a J3Icon, hidden from assistive technology; it ends its level's item, so a wrapped line ends with a chevron, as v1.38's row wraps. An item with hidden levels becomes one "…" button, named by the item's label or "Show N hidden levels", that opens a J3Menu of them in path order; choosing one fires select with that level, and a level with a destination is a real link there too. The app names the levels to collapse: a trail that marks none wraps instead of collapsing by itself. An empty hidden list is left out, and the current page is never collapsed. An item slot renders every level, including the parent and hidden current page on a coarse pointer. On a coarse pointer v1.38's parent-only look shows only the parent level visually (the last hidden one when the levels before the current page are collapsed; its link, else a text button at 11.5 px v5.type.font-ui on the trail's 18 px line, v5 muted, no frame, firing select), while the current page stays in the landmark visually hidden with aria-current="page" for assistive technology; either parent control answers across at least 24 x 24 px through a transparent extension (v1.38's touch reach, with no extra reach in a packed trail) and draws the focus ring on keyboard focus. The look is v1.38's final computed cascade, measured in Chromium: one wrapping row, 8 px between items and 4 px between lines, aligned on the text baseline, at 11 px / 18 px (v5.type.font-caption) in the mono face and v5 muted; links in v5 link with no text decoration, underlined instead by v1.38's reading-link strip, one device pixel (--hair, exact calc steps at 1.25, 1.5, 1.75, 2 and 3 dppx per A29/A32) of v5 link at 60 % that goes to full v5 link under a hover-capable pointer and on focus, with the link ring on keyboard focus: 1 px solid v5 focus at a 2 px offset; the current page bold in v5 heading; a 10 px chevron in v5 muted; the "…" button 24 px square with no frame and v5 icon dots, on the v5 selected fill under the pointer, on focus and while open, and a row that has one centres its levels. Measured in v1.38's 359 px States cell (Home, Projects, Theme) the trail is 18 px tall and its chevrons 10 x 10 px. The trail is chrome, so selection is off unless selectable turns it on.

## Focus ring

- Each level's link, or the parent link or button on a coarse pointer: 1 px solid v5 focus red, 2 px outside its edge.
- The … button of collapsed levels: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3BreadcrumbItem[]` | Yes | — | Ordered entries to display. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3BreadcrumbItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3BreadcrumbItem` | Emits the chosen entry. |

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
- `--hair`
- `--radius-none`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
