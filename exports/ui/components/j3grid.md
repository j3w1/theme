# @j3w1/ui 5.0.0-alpha.0 — J3Grid

Theme 5.0.0-alpha.0 · Layout > Arrange

[Documentation](https://j3w1.github.io/theme/components/j3grid/)

Lay out equally important summaries in columns.

## Example

```vue
<script setup lang="ts">
import { J3Grid } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="160">
    <p>Orders 128</p>
    <p>Pending 14</p>
    <p>Shipped 96</p>
    <p>Returned 2</p>
  </J3Grid>
</template>
```

## Usage

Use a minimum width to allow columns to wrap automatically. A fixed count works when every cell is short.

### On phones

Columns fall back to one when their minimum width no longer fits.

## States

- The component has one state; the examples above show it.

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Arranges children in equal columns without adding a role or landmark. Reading and focus order follow the source. Columns take a count (a number or a string of digits) or a grid template; a min above 0 makes as many columns of at least that many pixels as fit. Cells may shrink below their content width. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `gap` | `number` | No | — |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — |
| `padding` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |
| `columns` | `number \| string` | No | `2` |
| `min` | `number` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |

## Tokens

- `--v5-size-gap`

## Related

- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
