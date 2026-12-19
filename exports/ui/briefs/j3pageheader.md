# @j3w1/ui 5.0.0-alpha.0 — J3PageHeader brief

Theme 4.0.0 · Layout > Page

Import `J3PageHeader` from `@j3w1/ui`.

The header adds no tab stop. The leading slot, the title and the actions keep their own keyboard behavior in source order.

A header element with the title as a heading, level 1 by default; choose 2 to 4 from the surrounding document (any other value falls back to 1). Inside a page, section or article it is not a landmark; placed directly in the document body the browser exposes it as a banner. The default slot replaces the title text inside the heading; the description is a small line under it. v1.38 values: a wrapping row at least 28 px tall (the compact row height) with 8 px gaps; the title in v5 heading, bold, line height 1.3, 22, 18, 15 or 13 px for levels 1 to 4; the description 11 px on 16 px; the actions at the row's end, 11.5 px at 1.5, wrapping below the title on a narrow row. A level 2 title takes the row's free width and the header adds 8 px below it. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3pageheader.md) · [JSON contract](../contracts/j3pageheader.json) · [Documentation](https://j3w1.github.io/theme/components/j3pageheader/)
