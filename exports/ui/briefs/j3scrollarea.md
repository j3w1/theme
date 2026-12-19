# @j3w1/ui 5.0.0-alpha.0 — J3ScrollArea brief

Theme 4.0.0 · Layout > Page

Import `J3ScrollArea` from `@j3w1/ui`.

When the content overflows, the viewport is one tab stop; arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. The custom bar is pointer-only and hidden from assistive technology.

Give a label to expose the viewport as a named region. Without one it has no role. The 12 px gutter shows a 4 px indicator while the pointer or keyboard focus is inside and while scrolling, then fades after 1 s idle; using the gutter widens it to 8 px with arrows (none under 160 px). On touch the indicator shows only while scrolling and the thumb target is at least 44 px. Forced colours use the system scrollbar. Page areas never contain overscroll, so the page keeps scrolling at their edges. Positions are remembered per history entry and restored on Back, Forward and reload, also when content arrives up to 1.5 s later (restore, default on). The key is scrollKey, else the label plus the area's order among areas with the same label, so areas never share a position by accident; an area with neither does not restore.

[Example and API](../components/j3scrollarea.md) · [JSON contract](../contracts/j3scrollarea.json) · [Documentation](https://j3w1.github.io/theme/components/j3scrollarea/)
