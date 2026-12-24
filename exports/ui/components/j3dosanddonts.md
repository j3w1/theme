# @j3w1/ui 5.0.0-alpha.0 — J3DosAndDonts

Theme 5.0.0-alpha.0 · Docs kit > Page content

[Documentation](https://j3w1.github.io/theme/components/j3dosanddonts/)

Show one useful practice and one common mistake.

## Example

```vue
<script setup lang="ts">
import { J3DosAndDonts } from "@j3w1/ui/docs";
</script>

<template>
  <J3DosAndDonts
    good="Give a precise ETA and the time of the last update."
    bad="Avoid reporting an estimate as a confirmed arrival."
  />
</template>
```

## Usage

Use specific advice that a reader can apply immediately.

### Do and don't

- Do: Use specific advice that a reader can apply immediately.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

The pair becomes one column when both examples cannot fit side by side.

### Anatomy

A labelled pair gives a concrete action and explains what to avoid.

## States

- Paired guidance

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Renders a J3Prose auto-fit two-column grid (min 295 px per card, 12 px gap, stacking cleanly on narrow screens) pairing two 1 px v5 line bordered cards with no fill and 8 px padding: "✓ Do" headed in v5 green and "× Don’t" headed in v5 danger, each paired with body copy in v5 text. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `good` | `string` | No | — | Recommended practice. |
| `bad` | `string` | No | — | Mistake to avoid. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-danger`
- `--color-v5-green`
- `--color-v5-line`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-6`
- `--v5-size-space-8`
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
