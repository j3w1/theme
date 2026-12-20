# @j3w1/ui 5.0.0-alpha.0 — J3Provider

Theme 4.0.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3provider/)

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Provider, useSelectable, vJ3Selectable } from "@j3w1/ui";

const content = useSelectable("content");
</script>

<template>
  <J3Provider locale="en" time-zone="Asia/Shanghai" motion="reduce" :selectable="false">
    <J3Button>Save</J3Button>
    <J3Provider :selectable="content">
      <p>Changes saved.</p>
      <code v-j3-selectable="'all'">INV-123</code>
    </J3Provider>
  </J3Provider>
</template>
```

## Keyboard

The wrapper adds no tab stop. Its children keep their own keyboard behavior.

## Accessibility

Set locale to the language of the content. Use reduced motion when needed. Omitted timeZone and icons inherit from the enclosing provider or app. Set the app selection default with `app.use(J3w1UI, { selectable: true })`. Use the provider for a subtree, v-j3-selectable for one element and useSelectable() for custom content. The plugin also registers v-j3-scroll, the J3ScrollArea bar on an element that scrolls itself. Editable fields remain selectable. In development, Vue skips its hydration attribute check on an element that uses v-j3-selectable, so check that element's server and client attributes yourself.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |
| `motion` | `"auto" \| "reduce"` | No | Inherited (fallback `"auto"`) |
| `locale` | `string` | No | Inherited (fallback `"en"`) |
| `timeZone` | `string` | No | — |
| `icons` | `Readonly<Record<string, Component>>` | No | — |
| `dev` | `boolean` | No | Inherited (fallback `false`) |

| Slot | Props |
| --- | --- |
| `default` | — |

## Tokens

- `--color-surface-canvas`
- `--color-text-default`
- `--color-v5-skeleton`
- `--heading`
- `--mono`
- `--selection`
- `--selection-inactive`
- `--v5-type-font-panel`
