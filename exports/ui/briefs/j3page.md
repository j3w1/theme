# @j3w1/ui 5.0.0-alpha.0 — J3Page brief

Theme 5.0.0-alpha.0 · Layout > Page

Import `J3Page` from `@j3w1/ui`.

The page adds no tab stop. Its header, content and footer keep their own keyboard behavior and source order. With height set, the scroll area's viewport becomes one tab stop once its content scrolls.

Renders a main landmark, so use one page per document; to show a page inside another page, pass role="region" with a name, or use a panel. A title, or an actions slot, draws a J3PageHeader with the page's one level 1 heading, the description under it and any count as a J3Badge beside it; the header slot replaces that header. v1.38 values: a one-column grid with 16 px padding and a 16 px gap between header, content and footer (v5.size.space-lg); text 13 px on 18 px at the 16 px default, in rem so it follows the reader's text size, in v5 text; long words wrap anywhere instead of widening the page. The footer slot is a row ending at the right edge, 8 px between items, with a 1 px v5 line above and 8 px padding over it. height (a positive number of pixels, or a CSS length as a string) fixes the content's height and scrolls it in a J3ScrollArea named by the title; 0 or an empty string leaves it unset, as in v1.38. The scroll viewport is a tab stop named only by the title, so a page with a height needs a title; with a custom header slot, pass the title too: it names the scroll region while the slot draws the visible heading. An aria-label or aria-labelledby on the page names the main landmark, not the viewport. It has no scrollKey, so it keeps no scroll position. compact is accepted as in v1.38 and changes nothing on a page. On touch the column may shrink to the page width. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3page.md) · [JSON contract](../contracts/j3page.json) · [Documentation](https://j3w1.github.io/theme/components/j3page/)
