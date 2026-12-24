# @j3w1/ui 5.0.0-alpha.0 — J3Match

Theme 5.0.0-alpha.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3match/)

Highlight search words inside a result while keeping its original spelling.

## Example

```vue
<script setup lang="ts">
import { J3Match } from "@j3w1/ui";
</script>

<template>
  <p><J3Match text="Café delivery · Lima" query="cafe lim" /></p>
  <p><J3Match text="Café delivery · Lima" query="Cusco" /></p>
  <p><J3Match text="Café delivery · Lima" query="" /></p>
</template>
```

## Usage

Pass the full label as text and the search words as query. Matching ignores case and accents. An empty query leaves the label unchanged.

### Do and don't

- Do: Use the same query for the filter and its results.
- Don't: Avoid splitting a label into separate controls.

### On phones

The highlight follows the text when a search result wraps.

### Anatomy

Pass the full label as text and the search words as query. Matching ignores case and accents. An empty query leaves the label unchanged.

## States

- Two words
- No match
- Empty query

## Keyboard

The text adds no tab stop.

## Accessibility

Marks the characters of text that match the query words with a mark element, in the heading colour and bold with no fill, so the match does not rely on colour alone. Each word matches across accents and case, in any order; a word of 3 or more letters that does not occur whole matches its letters in order. Whole characters are marked, so an accent is never split from its letter and, where the browser provides Intl.Segmenter, an emoji sequence is never split; final sigma matches sigma. An empty query, or one that matches nothing, shows the plain text. The text stays in reading order, with each marked part exposed as a mark. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string \| number` | Yes | — | Text to display. |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-heading`
- `--color-v5-rose`

## Related

- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3DataTable](https://j3w1.github.io/theme/components/j3datatable/)
- [J3Tree](https://j3w1.github.io/theme/components/j3tree/)
- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
