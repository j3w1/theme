# @j3w1/ui 5.0.0-alpha.0 — J3ScrollArea

Theme 4.0.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3scrollarea/)

## Example

```vue
<script setup lang="ts">
import { J3ScrollArea } from "@j3w1/ui";

const orders = Array.from({ length: 40 }, (_, i) => `Order ${1001 + i}`);
</script>

<template>
  <J3ScrollArea label="Recent orders" style="height: 240px">
    <p v-for="order in orders" :key="order">{{ order }}</p>
  </J3ScrollArea>
</template>
```

## Keyboard

When the content overflows, the viewport is one tab stop; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The custom bar is pointer-only and hidden from assistive technology.

## Accessibility

Give a label to expose the viewport as a named region. Without one it has no role. The 12 px gutter shows a 4 px indicator while the pointer or keyboard focus is inside and while scrolling, then fades after 1 s idle; using the gutter widens it to 8 px with arrows (none under 160 px). On touch the indicator shows only while scrolling and the thumb target is at least 44 px. Forced colours use the system scrollbar. Page areas never contain overscroll, so the page keeps scrolling at their edges. Positions are remembered per history entry and restored on Back, Forward and reload, also when content arrives up to 1.5 s later (restore, default on). The key is scrollKey, else the label plus the area's order among areas with the same label, so areas never share a position by accident; an area with neither does not restore.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `horizontal` | `boolean` | No | `false` |
| `both` | `boolean` | No | `false` |
| `restore` | `boolean` | No | `true` |
| `scrollKey` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `measure` | — | `void` |
| `toTop` | `behavior?: "instant" \| "smooth"` | `void` |

## Tokens

- `--color-v5-control`
- `--color-v5-thumb-expanded`
- `--color-v5-thumb-indicator`
- `--v5-motion-collapse-time`
- `--v5-motion-expand-time`
- `--v5-motion-quick`
- `--v5-motion-slow`
- `--v5-size-expanded`
- `--v5-size-gutter`
- `--v5-size-indicator`
