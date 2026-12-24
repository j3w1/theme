# @j3w1/ui 5.0.0-alpha.0 — J3DocsLayout

Theme 5.0.0-alpha.0 · Docs kit > Navigation

[Documentation](https://j3w1.github.io/theme/components/j3docslayout/)

Keep navigation, the current article and its outline together.

## Example

```vue
<script setup lang="ts">
import { J3DocsLayout } from "@j3w1/ui/docs";
import { J3Prose } from "@j3w1/ui";
</script>

<template>
  <J3DocsLayout>
    <template #navigation>Portlight</template>
    <J3Prose as="section">
      <h4>First shipment</h4>
      <p>Choose a departure port.</p>
    </J3Prose>
    <template #outline>On this page</template>
  </J3DocsLayout>
</template>
```

## Usage

Place the article first in reading order on small screens. Give each rail a name.

### Do and don't

- Do: Place the article first in reading order on small screens. Give each rail a name.
- Don't: Avoid duplicating the page heading or presenting an unavailable destination.

### On phones

Open the sidebar as a drawer. Contents replaces the right-hand outline.

### Anatomy

Navigation, article and outline occupy named regions. Their source order survives a narrow layout.

## States

- Reading area

## Keyboard

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

## Accessibility

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Arranges three regions in a CSS grid (1fr / 2.5fr / 1fr with 16 px gap, collapsing to one column with 8 px gap at 620 px and narrower): an <aside> navigation rail (falling back to "Contents"), the default article slot (falling back to a J3Prose "Guide content" block), and the outline slot (falling back to "On this page"). Setting wide only adds the j3-docs-layout--wide class for the page's own wide-example styles; the layout itself does not change. Selection follows the provider, defaults to on for content, and scopes overrides to descendants.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui/docs`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `wide` | `boolean` | No | `false` | Add the j3-docs-layout--wide class for the page’s own wide styles. The layout itself does not change. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `navigation` | — | Left navigation rail. |
| `default` | — | Article or scrolling reading pane. |
| `outline` | — | Right section navigation. |

## Tokens

- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-space-16`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3DocsOutline](https://j3w1.github.io/theme/components/j3docsoutline/)
- [J3DocsSearch](https://j3w1.github.io/theme/components/j3docssearch/)
- [J3VersionSwitch](https://j3w1.github.io/theme/components/j3versionswitch/)
- [J3Pager](https://j3w1.github.io/theme/components/j3pager/)
- [J3PageActions](https://j3w1.github.io/theme/components/j3pageactions/)
- [J3ExampleFrame](https://j3w1.github.io/theme/components/j3exampleframe/)
- [J3ApiTable](https://j3w1.github.io/theme/components/j3apitable/)
- [J3DosAndDonts](https://j3w1.github.io/theme/components/j3dosanddonts/)
