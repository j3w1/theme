# @j3w1/ui 5.0.0-alpha.0 — J3Cluster

Theme 5.0.0-alpha.0 · Layout > Arrange

[Documentation](https://j3w1.github.io/theme/components/j3cluster/)

Group short labels or actions in a row that can wrap.

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster justify="end">
    <J3Button variant="tertiary">Cancel</J3Button>
    <J3Button>Save draft</J3Button>
    <J3Button variant="primary">Send</J3Button>
  </J3Cluster>
</template>
```

## Usage

Use a cluster for independent controls. Choose a toolbar when one arrow-key group is required.

### On phones

Actions wrap as a group and leave space between tap targets.

## States

- The component has one state; the examples above show it.

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Arranges children in a wrapping row without adding a role or landmark. Reading and focus order follow the source, never reversed. The gap defaults to v5.size.gap; gap and padding take pixels. Selection follows the provider and defaults to on for content.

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

| Slot | Props |
| --- | --- |
| `default` | — |

## Tokens

- `--v5-size-gap`

## Related

- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
