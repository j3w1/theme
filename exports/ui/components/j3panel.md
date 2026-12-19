# @j3w1/ui 5.0.0-alpha.0 — J3Panel

Theme 4.0.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3panel/)

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Panel } from "@j3w1/ui";
</script>

<template>
  <J3Panel :height="120" label="Packing list" scroll-key="packing-list">
    <template #header><h2>Packing list</h2></template>
    <p v-for="n in 12" :key="n">Carton {{ n }} packed and labelled.</p>
    <template #footer><J3Button>Review</J3Button></template>
  </J3Panel>
</template>
```

## Keyboard

The panel adds no tab stop of its own; its content keeps its own keyboard behavior and source order. With a height, content that overflows scrolls: the browser makes the scrolling content one tab stop, and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The j3w1 bar is pointer-only and hidden from assistive technology.

## Accessibility

A section that frames related content: the header slot, the content and the footer slot, in source order, as a grid with the v5 gap (8 px). It is drawn with a 1 px v5 line border on the v5 canvas, v5 panel padding (12 px; compact uses the v5 gap, 8 px), square corners and no shadow, as measured on the v1.38 panel. The footer is a row of its content aligned to the end, with the v5 gap, 8 px above it and a 1 px v5 line rule on top. A panel or card inside a panel draws no frame, fill or padding. height (pixels, or a CSS length) fixes the content's height; taller content scrolls through v-j3-scroll with the j3w1 bar, and without JavaScript the browser's own bar shows. label names that scrolling content as a region. Only a panel with a height and a scrollKey remembers its scroll position, under exactly that key and with the same rules as J3ScrollArea's scrollKey: kept per history entry, restored on Back, Forward and reload, and unique among mounted areas. Its keyboard focus ring is the scroll area's: 1 px v5 focus red, 3 px inside the edge, never after a mouse press. Use the header slot for the heading; the title, description and actions props of v1.38 come with J3PageHeader and the count with J3Badge. Selection follows the provider and defaults to on for content.

## Focus ring

- The content, when the panel has a height and its content scrolls (the browser makes the scroller a tab stop): 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `compact` | `boolean` | No | `false` |
| `height` | `number \| string` | No | — |
| `label` | `string` | No | — |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `header` | — |
| `default` | — |
| `footer` | — |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-line`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
