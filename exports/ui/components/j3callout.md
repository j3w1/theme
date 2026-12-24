# @j3w1/ui 5.0.0-alpha.0 — J3Callout

Theme 5.0.0-alpha.0 · Docs kit > Page content

[Documentation](https://j3w1.github.io/theme/components/j3callout/)

Give a note, tip, warning or error its own glyph and tone.

## Example

```vue
<script setup lang="ts">
import { J3Callout } from "@j3w1/ui/docs";
</script>

<template>
  <J3Callout kind="tip" title="Track a shipment" text="Pin the container to receive ETA changes." />
</template>
```

## Usage

Use a warning when readers can prevent a problem. Give them the next step.

### Do and don't

- Do: Use a warning when readers can prevent a problem. Give them the next step.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

The glyph and title precede a wrapping message in the reading column.

### Anatomy

A status glyph and short title introduce the message.

## States

- Tip
- Error

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Renders a J3Prose callout block (8 12 px padding, 4 px grid gap) tinted at 8 % tone over v5 canvas with a 30 % tone border, v5 rose body copy, and a bold inline-flex title pairing a 14 px J3Icon glyph with the tone label or custom title (note: sky/note, tip: green/idea, warning: gold/warning, danger and error: danger/close). Unknown kinds fall back safely to note; the default slot replaces the plain text prop. Selection follows the provider, defaults to on for content, and scopes overrides to descendants.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `"note" \| "tip" \| "warning" \| "danger" \| "error"` | No | `"note"` | Choose note, tip, warning, danger or error. It sets the tone, the default glyph and the default title. |
| `title` | `string` | No | — | Optional heading. |
| `text` | `string` | No | — | Message body. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-rose`
- `--color-v5-sky`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-reading`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsLayout](https://j3w1.github.io/theme/components/j3docslayout/)
- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
