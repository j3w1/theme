# @j3w1/ui 5.0.0-alpha.0 — J3Pagination

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3pagination/)

Move through numbered pages or append the next set of rows.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Pagination, J3Provider } from "@j3w1/ui";

const page = ref(2);
</script>

<template>
  <J3Provider>
    <J3Pagination v-model="page" :pages="6" />
  </J3Provider>
</template>
```

## Usage

The model starts at one. First and last boundaries disable the corresponding action. Show more emits a request.

### Do and don't

- Do: Disable Prev on page 1 and Next on the final page at 38%.
- Don't: Don’t hide disabled Prev/Next buttons — hiding shifts button positions.

### On phones

Load more appends the next page without replacing earlier rows.

### Anatomy

1. **Page** numbers show the current page on a wine fill.
2. **Previous** and next actions disable at the limits.

## States

- At first page (Prev 38%)
- At last page (Next 38%)

## Keyboard

Each enabled button (Previous, numbered pages, Next, or the append Show more / Load more button) is a native button tab stop in source order. Enter and Space activate the focused button; disabled boundary controls (Previous on page 1, Next or append on the last page) are skipped by Tab and ignore activation. When modelValue lies outside the pages, Previous or Next moves to the nearest real page.

## Accessibility

Renders a nav landmark (aria-label "Pagination" by default, or custom aria-label / aria-labelledby) holding Previous, the compact v1.38 page window (first page, neighbors of current, last page, separated by decorative aria-hidden ellipses), and Next inside a 1 px v5 edge frame on v5 canvas with 1 px v5 structure vertical seams between adjacent page numbers. Each page button carries aria-label="Page N" and the active page carries aria-current="page" with bold v5 heading ink on v5 select (v5 on-hover / v5 on-press, D-062). Disabled Previous and Next keep opacity 1 on the button and fade their label to 38 % so the joined frame stays intact. When more is true or on coarse pointers, it renders a single Show more / Load more J3Button. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside every enabled button, never after a mouse press; under forced colours, focus rings use Highlight, and the current page uses a Highlight fill with HighlightText ink and a HighlightText ring. Selection follows the provider and defaults to off for chrome.

## Focus ring

- An enabled pagination button (Previous, page number, Next, or Show more / Load more): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | `1` | Parent value for modelValue. |
| `pages` | `number` | No | `1` | Available pages or total page count. |
| `more` | `boolean` | No | `false` | Show one Show more button instead of page numbers. On touch the button is always shown, as Load more. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `page: number` | Write the new value to modelValue. |
| `more` | — | Emits the request for the next page. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-structure`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-size-control-icon-gap`
- `--v5-size-hair`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
