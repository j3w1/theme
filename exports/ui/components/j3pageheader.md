# @j3w1/ui 5.7.0 — J3PageHeader

Theme 5.7.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3pageheader/)

Align a title, count and action without adding a panel.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3PageHeader } from "@j3w1/ui";

const last = ref("");
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3PageHeader title="Shipments" :count="8" :level="2">
      <template #actions><J3Button @click="last = 'Refreshed'">Refresh</J3Button></template>
    </J3PageHeader>
    <small role="status">{{ last }}</small>
  </div>
</template>
```

## Usage

Choose the heading level from the surrounding document. Keep actions short so the row can wrap.

### Do and don't

- Do: Put the primary action at the end of the title row.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Actions wrap below the title so the heading stays readable.

### Anatomy

1. **Title** identifies the view.
2. **Description** adds context.
3. **Actions** apply to the current view.

## States

- The component has one state; the examples above show it.

## Keyboard

The header adds no tab stop. The leading slot, the title and the actions keep their own keyboard behavior in source order.

## Accessibility

A header element with the title as a heading, level 1 by default; choose the level from the surrounding document, 1 to 6 as a number or its numeric string, "1" to "6" (any other value falls back to 1). Levels 1 to 4 are styled; levels 5 and 6 keep the browser's heading look and inherit the row's colour and line height. Inside a page, section or article it is not a landmark; placed directly in the document body the browser exposes it as a banner. The default slot replaces the title text inside the heading; the description is a small line under it. count renders a default quiet J3Badge between the title and the actions (16 px tall with 0 4 px padding, a 1 px v5 line frame on v5 canvas, 11 / 14 px v5 muted text, centred on the row with 8 px gaps, non-selectable chrome), writing finite numbers as 1,200 in every locale; 0 renders and undefined, null or an empty string draw none. The look: a wrapping row at least 28 px tall (the compact row height) with 8 px gaps; the title in v5 heading, bold, line height 1.3, 22, 18, 15 or 13 px for levels 1 to 4; the description 11 px on 16 px; the actions at the row's end, 11.5 px at 1.5, wrapping below the title on a narrow row. Text sizes are in rem, so they follow the reader's text size (13 px on 18 px at the 16 px default). A level 2 title takes the row's free width and the header adds 8 px below it, over the title line: one device pixel across the header's full width at its bottom edge, in v5 title-line (a 1 px bar scaled from the bottom at 1.25, 1.5, 1.75, 2 and 3 dppx), decorative only. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| "1" \| "2" \| "3" \| "4" \| "5" \| "6"` | No | `1` | Heading level in the document hierarchy. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Replace the title text. It stays inside the heading. |
| `actions` | — | Provide custom actions content. |
| `leading` | — | Provide custom leading content. |

## Tokens

- `--color-v5-heading`
- `--color-v5-item-title`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-title-line`
- `--density-row-height`
- `--font-weight-bold`
- `--v5-size-gap`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-h1`
- `--v5-type-font-h2`
- `--v5-type-font-h3`
- `--v5-type-font-h4`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-heading`
- `--v5-type-leading-ui`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
