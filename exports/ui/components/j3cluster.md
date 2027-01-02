# @j3w1/ui 5.8.0 — J3Cluster

Theme 5.8.0 · Layout > Arrange

[Documentation](https://j3w1.github.io/theme/components/j3cluster/)

Group short labels or actions in a row that can wrap.

## Example

```vue
<script setup lang="ts">
import { J3Badge, J3Chip, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="8" justify="start">
    <J3Badge tone="ok" label="Ready" />
    <J3Chip label="Batch 14" />
  </J3Cluster>
</template>
```

## Usage

Use a cluster for independent controls. Set :wrap="false" to keep items on one row. Choose a toolbar when one arrow-key group is required.

### Do and don't

- Do: Keep the most common action first when the row wraps.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Actions wrap as a group and leave space between tap targets.

### Anatomy

1. **Items** share a row when space permits.
2. **Wrapping** moves whole controls onto the next line.

## States

- The component has one state; the examples above show it.

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Arranges children in a wrapping row without adding a role or landmark (set wrap=false for flex-wrap: nowrap). Reading and focus order follow the source, never reversed. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.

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
| `wrap` | `boolean` | No | `true` | Wrap items onto additional rows when width runs out. On by default; set false to keep one row (flex-wrap: nowrap). |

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
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
