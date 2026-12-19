# @j3w1/ui 5.0.0-alpha.0 — J3ScrollArea brief

Theme 4.0.0 · Layout > Page

Import `J3ScrollArea` from `@j3w1/ui`.

When the content overflows, the viewport is one tab stop; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The custom bar is pointer-only and hidden from assistive technology.

Give a label to expose the viewport as a named region. Without one it has no role. The 12 px gutter shows a 4 px indicator while the pointer or keyboard focus is inside and while scrolling, then fades after 1 s idle; using the gutter widens it to 8 px with arrows (none under 160 px). On touch the indicator shows only while scrolling and the thumb target is at least 44 px. Forced colours use the system scrollbar. Page areas never contain overscroll, so the page keeps scrolling at their edges; on touch, a swipe that latches to an area resting on its edge is handed on to the page after 24 px. It is deliberately not handed on where the touch-action forbids panning, the app cancels the swipe, the swipe starts on a nested scroller, or it is mostly sideways, and never on a page locked with overflow hidden or clip on html or body, which includes app shells whose body scrolls. For an element that scrolls itself (a code block, a table wrapper, a list), use v-j3-scroll instead of wrapping it: the directive draws the same bar over the element's padding box from an overlay placed as its next sibling, with no wrapper and no layout change, follows the element's own overflow for its axes, and hides the native bar only once it has mounted, so a page without JavaScript keeps the browser's bar. The overlay is a sibling, so :last-child and + selectors on that parent see it. It adds no tab stop or role; the browser makes a scroller keyboard-focusable on its own. Not for html or body: the page bar comes with the docs shell.

[Example and API](../components/j3scrollarea.md) · [JSON contract](../contracts/j3scrollarea.json) · [Documentation](https://j3w1.github.io/theme/components/j3scrollarea/)
