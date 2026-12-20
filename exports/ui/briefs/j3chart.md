# @j3w1/ui 5.0.0-alpha.0 — J3Chart brief

Theme 5.0.0-alpha.0 · Charts > Trends

Import `J3Chart` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button) and the chart surface (role slider), or horizontal bar rows, treemap tiles, and donut legend buttons on those variants; when the accessible data table overflows, its scroll region takes tabindex 0. ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted marks, announcing each reading in the polite aria-live output; Enter and Space emit select for the active mark and Escape cancels an active drag or cursor. On keyboard focus the core chart and donut SVG surfaces draw a 1 px solid v5 focus ring 2 px inside their edge, special-plot slider surfaces draw it 2 px outside, and hbar/treemap items draw it 1 px inside (Highlight under forced colours), never after a mouse press.

Renders one shared chart foundation with a warm-only series palette (no blue in chart series; optional item/series color overrides are restricted to approved v5 series role keys), non-colour SVG patterns on grouped/stacked bars and dash patterns on multi-line series surviving forced colours, tabular figures, missing-value dashes, optional forecast caps and utilization tracks, and a View as table toggle exposing variant-specific normalized series data (including OHLC columns for candlestick and Increase/Decrease/Total columns for waterfall) in an accessible data table. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty data delegates to J3EmptyState. Compact charts omit the header and table toggle across both core and special chart types. On touch, tapping or dragging inspects marks with pointer capture, Escape cancels a drag and suppresses click selection, and replacing items mid-drag cancels the active transaction. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3chart.md) · [JSON contract](../contracts/j3chart.json) · [Documentation](https://j3w1.github.io/theme/components/j3chart/)
