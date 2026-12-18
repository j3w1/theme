# @j3w1/ui 5.0.0-alpha.0 — J3Icon

Theme 4.0.0 · Text and content > Icons and marks

[Documentation](https://j3w1.github.io/theme/components/j3icon/)

## Example

```vue
<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
</script>

<template>
  <p><J3Icon name="incoming" /> Incoming</p>
  <p><J3Icon name="outgoing" tone="secondary" /> Outgoing</p>
  <p><J3Icon name="transfer" tone="active" :size="18" /> Transfer</p>
  <p><J3Icon name="j3w1" :size="24" /> j3w1</p>
</template>
```

## Keyboard

The decorative icon adds no tab stop. Put the accessible name on the control.

## Accessibility

Pair symbols with visible text. The icon is hidden from assistive technology. Size follows density unless specified in pixels. Selection follows the provider and defaults to off for chrome.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `name` | `string` | Yes | — |
| `size` | `number` | No | — |
| `tone` | `"default" \| "secondary" \| "active"` | No | `"default"` |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-icon-default`
- `--color-text-bright`
- `--color-text-muted`
- `--density-icon`
- `--icon-stroke`
