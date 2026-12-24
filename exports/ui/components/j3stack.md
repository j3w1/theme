# @j3w1/ui 5.0.0-alpha.0 — J3Stack

Theme 5.0.0-alpha.0 · Layout > Arrange

[Documentation](https://j3w1.github.io/theme/components/j3stack/)

Space a vertical sequence of controls or messages.

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <p>Shipment 4471 cleared customs.</p>
    <p>Pickup is booked for Friday.</p>
    <J3Button>Open shipment</J3Button>
  </J3Stack>
</template>
```

## Usage

Follow reading order. Set gap once on the stack and keep the children free of extra margins.

### Do and don't

- Do: Use the same gap between related fields.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Stack items vertically so labels can expand without a fixed width.

### Anatomy

1. **Items** flow vertically in source order.
2. **Spacing** sets the distance between items.

## States

- The component has one state; the examples above show it.

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Arranges children in one column without adding a role or landmark. Reading and focus order follow the source. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.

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
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
