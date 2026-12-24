# @j3w1/ui 5.0.0-alpha.0 — J3Page

Theme 5.0.0-alpha.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3page/)

Frame a complete view with a single primary title.

## Example

```vue
<script setup lang="ts">
import { J3Button, J3Page, J3Status } from "@j3w1/ui";
</script>

<template>
  <J3Page title="Batch review" description="5 orders awaiting sign-off">
    <template #actions>
      <J3Button>Export</J3Button>
    </template>
    <J3Status state="review" label="Review in progress" />
    <template #footer>
      <J3Button variant="primary">Sign off</J3Button>
    </template>
  </J3Page>
</template>
```

## Usage

Use one main landmark per document. In a small embed, place the page in its own review frame or use J3Panel.

### Do and don't

- Do: Use a single scroll owner for the main content.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Use a single reading column and reserve the bottom safe area for navigation.

### Anatomy

1. The view has a title, optional actions, a content area and a footer. Let the page own its primary heading.

## States

- The component has one state; the examples above show it.

## Keyboard

The page adds no tab stop. Its header, content and footer keep their own keyboard behavior and source order. With height set, the scroll area's viewport becomes one tab stop once its content scrolls.

## Accessibility

Renders a main landmark, so use one page per document; to show a page inside another page, pass role="region" with a name, or use a panel. A title, or an actions slot, draws a J3PageHeader with the page's one level 1 heading, the description under it and any count as a J3Badge beside it; the header slot replaces that header. v1.38 values: a one-column grid with 16 px padding and a 16 px gap between header, content and footer (v5.size.space-lg); text 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size, in v5 text; long words wrap anywhere instead of widening the page. The footer slot is a row ending at the right edge, 8 px between items, with a 1 px v5 line above and 8 px padding over it. height (a positive number of pixels, or a CSS length as a string) fixes the content's height and scrolls it in a J3ScrollArea named by the title; 0 or an empty string leaves it unset, as in v1.38. The scroll viewport is a tab stop named only by the title, so a page with a height needs a title; with a custom header slot, pass the title too: it names the scroll region while the slot draws the visible heading. An aria-label or aria-labelledby on the page names the main landmark, not the viewport. It has no scrollKey, so it keeps no scroll position. compact is accepted as in v1.38 and changes nothing on a page. On touch the column may shrink to the page width. Selection follows the provider and defaults to on for content.

## Focus ring

- Its scroll area's viewport, when height is set and the content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `description` | `string` | No | — | Explanation below the heading. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `compact` | `boolean` | No | `false` | Add the class j3-page--compact for your own styles. The page looks the same without them. |
| `height` | `number \| string` | No | — | Height of the visible area in pixels. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header` | — | Provide custom header content. |
| `actions` | — | Provide custom actions content. |
| `footer` | — | Content below the main body. |

## Tokens

- `--color-v5-line`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-lg`
- `--v5-type-font-panel`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
