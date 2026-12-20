# @j3w1/ui 5.0.0-alpha.0 — J3DiffView brief

Theme 5.0.0-alpha.0 · Developer tools > Code

Import `J3DiffView` from `@j3w1/ui`.

Scrolls inside J3ScrollArea: when lines overflow, the viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.

Renders unified or side-by-side Before and After diffs on v5 canvas in a 1 px v5 track frame with tabular 12 / 20 px mono rows (D-061 rem products). Each row shows its gutter line number in 11 px v5 muted separated by a 1 px v5 line border, a bold sign (+ for added, − for removed, ~ for changed, space for context) so state never relies on colour alone, and the line text (highlighting line.mark inside a mark element on v5 diff-word-add or v5 diff-word-remove with v5 heading text). Added rows use v5 diff-add fill and v5 green text, removed rows use v5 diff-remove fill and v5 diff-remove-text, and changed rows use v5 diff-change fill and v5 bright text. Split mode lays out Before and After sections in two columns separated by 12 px and collapses to one column at 540 px or narrower. Syntax highlighting is loaded lazily through @j3w1/ui/code when language is set (never bundling Shiki into the main entry); server renders and environments without the optional highlighter render plain text immediately with word marks preserved. The scrolling region is named by label (default "Difference"). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3diffview.md) · [JSON contract](../contracts/j3diffview.json) · [Documentation](https://j3w1.github.io/theme/components/j3diffview/)
