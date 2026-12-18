# @j3w1/ui 5.0.0-alpha.0 — J3Provider

Theme 4.0.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3provider/)

## Example

```vue
<script setup lang="ts">
import { J3Provider } from "@j3w1/ui";
</script>

<template>
  <J3Provider locale="en" motion="reduce">
    <p>Changes saved.</p>
  </J3Provider>
</template>
```

## Keyboard

The wrapper adds no tab stop. Its children keep their own keyboard behavior.

## Accessibility

Set locale to the language of the content. Use reduced motion when needed.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |
| `motion` | `"auto" \| "reduce"` | No | Inherited (fallback `"auto"`) |
| `locale` | `string` | No | Inherited (fallback `"en"`) |
| `dev` | `boolean` | No | Inherited (fallback `false`) |

| Slot | Props |
| --- | --- |
| `default` | — |

## Tokens

- `--color-surface-canvas`
- `--color-text-default`
- `--font-size-ui-md`
- `--heading`
- `--mono`
- `--selection`
- `--selection-inactive`
