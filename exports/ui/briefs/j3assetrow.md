# @j3w1/ui 5.0.0-alpha.0 — J3AssetRow brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3AssetRow` from `@j3w1/ui`.

When interactive is true (default), the row is one native button tab stop: Enter or Space activates it and emits select with { code, name, amount }, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only. When interactive is false or loading is true, the row adds no tab stop.

Displays one account or market instrument in a four-column aligned grid: a fixed-pixel 32 px J3CurrencyCoin (or, when initials is set, a circular initials badge that is 32 px at the default text size and grows with text scaling, as its column does), wrapping account name and subtitle/code, an optional 68 x 22 px inline mini sparkline (hidden in containers at or below 550 px and on coarse pointers so values never crowd), and a right-aligned tabular J3Money figure over an optional unsigned directional change pill built on J3Status. Interactive rows expose aria-pressed reflecting selected, fill with color.v5.hover when selected or hovered under hover pointers, color.v5.on-hover / color.v5.on-press when hovered or pressed while selected (D-062), and color.v5.select when pressed. Respects usePrivacyMode masking through J3Money; loading renders an avatar J3Skeleton with aria-busy; forced-colors mode highlights selected rows in Highlight/HighlightText. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3assetrow.md) · [JSON contract](../contracts/j3assetrow.json) · [Documentation](https://j3w1.github.io/theme/components/j3assetrow/)
