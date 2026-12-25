# @j3w1/ui 5.0.0 — J3Panel

Theme 5.0.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3panel/)

Keep a scannable group of records and its actions together.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ListRow, J3Panel } from "@j3w1/ui";

const last = ref("");
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3Panel title="Packing list" :count="5">
      <J3ListRow title="Labels" value="18" />
      <J3ListRow title="Receipts" value="8" />
      <template #footer><J3Button @click="last = 'Marked for review'">Review</J3Button></template>
    </J3Panel>
    <small role="status">{{ last }}</small>
  </div>
</template>
```

## Usage

For long content, bound the body height. Actions belong in the header or footer so they remain reachable.

### Do and don't

- Do: Keep the panel title visible while long content scrolls.
- Don't: Avoid a second frame around an already bordered region.

### On phones

The heading stays outside the scrollable body to keep its context visible.

### Anatomy

1. A count and short actions share the header. The height prop bounds the body. The footer stays outside that scroll region.

## States

- The component has one state; the examples above show it.

## Keyboard

The panel adds no tab stop of its own; its content keeps its own keyboard behavior and source order. With a height, content that overflows scrolls: Firefox makes the scrolling content one tab stop; Chromium does so only when the content holds no focusable control, and otherwise Tab reaches the controls inside it; Safari is not verified; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The j3w1 bar is pointer-only and hidden from assistive technology.

## Accessibility

A section that frames related content: its header, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). A title (or an actions slot) draws the header as a J3PageHeader at level 2: the title as a level 2 heading, the description under it, any count as a J3Badge beside it, the actions at the row's end, and the level 2 title line, one device pixel in v5 title-line across the header's bottom edge, 8 px under its text; the header slot replaces that header. It is drawn with a 1 px v5 line border on the v5 canvas, v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow; its text follows the page around it. The footer is a row of its content aligned to the end, with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A panel or card inside a panel draws no frame, fill or padding. height (a positive number of pixels, or a CSS length) fixes the content's height; 0 or an empty string leaves it unset; taller content scrolls through v-j3-scroll with the j3w1 bar, and without JavaScript the browser's own bar shows. label names that scrolling content as a region, and the title names it when label is unset. Only a panel with a height and a scrollKey remembers its scroll position, under exactly that key and with the same rules as J3ScrollArea's scrollKey: kept per history entry, restored on Back, Forward and reload, unique among mounted areas, and kept across an in-place content refresh while refreshing is set. Its keyboard focus ring is the scroll area's: 1 px v5 focus red, 3 px inside the edge, never after a mouse press. Selection follows the provider and defaults to on for content.

## Focus ring

- The content, when the panel has a height and its content scrolls (the browser makes the scroller a tab stop): 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Use smaller internal spacing. |
| `height` | `number \| string` | No | — | Height of the visible area in pixels. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. It needs a height. |
| `refreshing` | `boolean` | No | `false` | Set while replacing content in place to keep the scroll position until the refreshed content is back. It has an effect only with height and a scrollKey. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `default` | — | Main content supplied by the caller. |
| `footer` | — | Content below the main body. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-line`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-12`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
