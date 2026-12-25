# @j3w1/ui 5.1.0 — J3ScrollArea

Theme 5.1.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3scrollarea/)

Bound a scrolling region and keep the same scrollbar as the page.

## Example

```vue
<script setup lang="ts">
import { J3ListRow, J3ScrollArea } from "@j3w1/ui";
</script>

<template>
  <J3ScrollArea label="Order queue" selectable style="height: 156px">
    <J3ListRow v-for="n in 20" :key="n" :title="`Batch ${n}`" meta="Awaiting review" />
  </J3ScrollArea>
</template>
```

## Usage

Give the scrolling region a name. Back, Forward and reload restore the reading position.

### Do and don't

- Do: Bound one dimension and leave room for the thumb.
- Don't: Avoid a second frame around an already bordered region.

### On phones

Swipe inside the panel. A visible indicator marks content beyond its edge.

### Anatomy

1. A native scrolling viewport supplies movement. The overlaid thumb and arrows occupy a 12 px gutter without shifting content.

## States

- The component has one state; the examples above show it.

## Keyboard

When the content overflows, the viewport is one tab stop; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The custom bar is pointer-only and hidden from assistive technology.

## Accessibility

Give a label to expose the viewport as a named region. Without one it has no role. On keyboard focus the scrolling viewport draws a 1 px focus-red ring 3 px inside its edge, never after a mouse press. The 12 px gutter shows a 4 px indicator while the pointer or keyboard focus is inside and while scrolling, then fades after 1 s idle; using the gutter widens it to 8 px with arrows (none under 160 px). On touch the indicator shows only while scrolling and the thumb target is at least 44 px. Forced colours use the system scrollbar. Only an area with a scrollKey remembers its position: it is kept per history entry under exactly that key and restored on Back, Forward and reload, also when its content arrives later (restore, default on): the area goes to the saved place as soon as there is room for it, unless the reader scrolls first, or opens or closes something in it with a press. After 1.5 s a new page or address ends the wait too. To end it and show the top, call toTop(). Set refreshing while replacing content in place to keep the saved place until the refreshed content returns (cancelled at once if the reader scrolls, or opens or closes something in it with a press, or by toTop(), a new page, or a new address in the same entry). The saved place is kept for the next visit, unless the reader scrolls; then the new place is saved. A label never makes an area remember, so give every area that should keep its place (a sidebar, a table of contents, a code block) its own scrollKey. Each scrollKey must be unique among mounted areas, and a kept-alive inactive area counts as mounted: while one area holds a key, a later area with the same key waits and remembers nothing until the first unmounts or changes its scrollKey, then takes the key; development builds warn about an area still waiting once an update is done. Keys may move between areas in one update, as in a list rendered by index: each area then shows the position stored for its new key. Changing scrollKey shows the position stored for the new key. An area kept alive shows its position again when reactivated, and an area that stays mounted across a navigation shows on Back and Forward what it showed in each entry. History writes share one budget of at most 80 in any 30 s, below the strictest browser limit, so the app's own navigation always has room; a position still waiting for the budget is written as the page is left, which may add one write per leave. Page areas never contain overscroll, so the page keeps scrolling at their edges; on touch, a swipe that latches to an area resting on its edge is handed on to the page after 24 px. It is deliberately not handed on where the touch-action forbids panning, the app cancels the swipe, the swipe starts on a nested scroller, or it is mostly sideways, and never on a page locked with overflow hidden or clip on html or body, which includes app shells whose body scrolls. For an element that scrolls itself (a code block, a table wrapper, a list), use v-j3-scroll instead of wrapping it: the directive draws the same bar over the element's padding box from an overlay placed as its next sibling, with no wrapper and no layout change, follows the element's own overflow for its axes, and hides the native bar only once it has mounted, so a page without JavaScript keeps the browser's bar. On platforms with classic scrollbars, hiding the native bar gives its width back to the content. The overlay is a sibling, so :last-child and + selectors on that parent see it; it is placed again after every patch of the element itself, before it shows and on every frame while shown, so it follows layout shifts, moves and ancestor scrolling, clipped to the ancestors between the element and its own containing block; while hidden it takes no pointer events, so an overlay left behind by a move that patches no element (a component whose root carries the directive, or a TransitionGroup leave) is inert until it shows. The overlay takes the element's kind of positioning, fixed for a fixed element, so an ancestor clips both or neither. It adds no tab stop or role; the browser makes a scroller keyboard-focusable on its own. Not for html or body: the page bar comes with the docs shell.

## Focus ring

- The viewport, when its content scrolls (tabindex 0): 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `horizontal` | `boolean` | No | `false` | Scroll along the horizontal axis. |
| `both` | `boolean` | No | `false` | Allow scrolling on both axes. |
| `restore` | `boolean` | No | `true` | Set it to false to stop keeping the scroll position. It has an effect only with a scrollKey. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. |
| `refreshing` | `boolean` | No | `false` | Set while replacing content in place to keep the scroll position until the refreshed content is back. It has an effect only with a scrollKey and restore. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `measure` | — | `void` | Recalculate the scroll range after layout changes. |
| `toTop` | `behavior?: "instant" \| "smooth"` | `void` | Return to the start of the scroll area. |

## Tokens

- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-thumb-expanded`
- `--color-v5-thumb-indicator`
- `--v5-motion-collapse-time`
- `--v5-motion-expand-time`
- `--v5-motion-quick`
- `--v5-motion-slow`
- `--v5-size-expanded`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-indicator`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
