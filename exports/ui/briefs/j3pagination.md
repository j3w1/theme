# @j3w1/ui 5.0.0-alpha.0 — J3Pagination brief

Theme 5.0.0-alpha.0 · Navigation > In the page

Import `J3Pagination` from `@j3w1/ui`.

Each enabled button (Previous, numbered pages, Next, or the append Show more / Load more button) is a native button tab stop in source order. Enter and Space activate the focused button; disabled boundary controls (Previous on page 1, Next or append on the last page) are skipped by Tab and ignore activation. When modelValue lies outside the pages, Previous or Next moves to the nearest real page.

Renders a nav landmark (aria-label "Pagination" by default, or custom aria-label / aria-labelledby) holding Previous, the compact v1.38 page window (first page, neighbors of current, last page, separated by decorative aria-hidden ellipses), and Next inside a 1 px v5 edge frame on v5 canvas with 1 px v5 structure vertical seams between adjacent page numbers. Each page button carries aria-label="Page N" and the active page carries aria-current="page" with bold v5 heading ink on v5 select (v5 on-hover / v5 on-press, D-062). Disabled Previous and Next keep opacity 1 on the button and fade their label to 38 % so the joined frame stays intact. When more is true or on coarse pointers, it renders a single Show more / Load more J3Button. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside every enabled button, never after a mouse press; under forced colours, focus rings use Highlight, and the current page uses a Highlight fill with HighlightText ink and a HighlightText ring. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3pagination.md) · [JSON contract](../contracts/j3pagination.json) · [Documentation](https://j3w1.github.io/theme/components/j3pagination/)
