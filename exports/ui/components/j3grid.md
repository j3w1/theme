# @j3w1/ui 5.0.0-alpha.0 — J3Grid

Theme 5.0.0-alpha.0 · Layout > Arrange

[Documentation](https://j3w1.github.io/theme/components/j3grid/)

Lay out equally important summaries in columns.

## Example

```vue
<script setup lang="ts">
import { J3Grid, J3Stat } from "@j3w1/ui";
</script>

<template>
  <!-- A fixed count suits short cells; :min="160" wraps the columns instead. -->
  <J3Grid :columns="2" :gap="12">
    <J3Stat label="Open" :value="18" />
    <J3Stat label="Closed" :value="42" />
    <J3Stat label="Review" :value="4" />
  </J3Grid>
</template>
```

## Usage

Use a minimum width to allow columns to wrap automatically. A fixed count works when every cell is short.

### Do and don't

- Do: Choose a minimum column width that fits your longest label.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Columns fall back to one when their minimum width no longer fits.

### Anatomy

1. **Columns** fit the available width.
2. **Gap** keeps adjacent items separate.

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

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gap` | `number` | No | — | Space between adjacent children in pixels. |
| `align` | `"start" \| "center" \| "end" \| "stretch" \| "baseline"` | No | — | Alignment across the short axis. |
| `justify` | `"start" \| "center" \| "end" \| "space-between" \| "space-around" \| "space-evenly"` | No | — | Alignment along the main axis. |
| `padding` | `number` | No | — | Inner spacing in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `columns` | `number \| string` | No | `2` | Column definitions or number of tracks. |
| `min` | `number` | No | — | Smallest column width in pixels. The grid then fits as many equal columns as it can. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--v5-size-gap`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
