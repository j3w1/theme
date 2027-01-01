# @j3w1/ui 5.8.0 — J3DescriptionList

Theme 5.8.0 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3descriptionlist/)

Pair stable labels with facts about one record.

## Example

```vue
<script setup lang="ts">
import { J3DescriptionList } from "@j3w1/ui";

const facts = {
  Package: "@j3w1/ui · 5.0.0 proposal",
  Tarball: "j3w1-ui-5.0.0.tgz",
  Format: "Vue 3.5 components",
  Dependencies: "Vue ^3.5 peer",
};
</script>

<template>
  <J3DescriptionList :items="facts" selectable />
</template>
```

## Usage

Use a table for comparisons across multiple records. Long values wrap within the second column.

### Do and don't

- Do: Set selectable="all" on hashes, commit SHAs and file paths.
- Don't: Don’t use a multi-column table for a single record’s key-value fields.

### On phones

Keep values with their labels and let long descriptions wrap.

### Anatomy

1. **Term** identifies each value.
2. **Description aligns** with its term and can contain a component.

## States

- Default (selectable="all" on hashes)
- Loading skeleton

## Keyboard

The description list adds no tab stop. Any interactive control placed inside the value slot keeps its own tab order.

## Accessibility

Renders a native semantic dl of dt terms and dd values on v5 canvas with a 1 px v5 line border, 10 px 12 px padding, 8 px 16 px gaps, baseline alignment, subtle darker-rose terms in a minmax(80 px, 32 %) column and wrapping text-rose values (overflow-wrap anywhere) on 12 / 18 px text. Accepts either an array of objects or a plain record, formatting finite numbers with comma grouping and a true minus sign and exposing the value scoped slot with { item }. An array item can set labelTone to violet, sky or link to colour and bold its term. Set selectable to "all" on hashes, commit SHAs or identifiers for one-click copy-whole selection. loading sets aria-busy true and renders a three-line J3Skeleton placeholder. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3DescriptionListItem[] \| Readonly<Record<string, unknown>>` | No | — | Ordered entries to display. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `value` | `item: J3DescriptionListNormalizedItem` | Current value to display. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-line`
- `--color-v5-link`
- `--color-v5-sky`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-violet`
- `--font-weight-bold`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-8`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
