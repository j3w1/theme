# @j3w1/ui 5.0.0-alpha.0 — J3Chart brief

Theme 5.0.0-alpha.0 · Charts > Trends

Import `J3Chart` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button) and the chart surface (role slider). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted marks, announcing each reading in the polite aria-live output; Enter and Space emit select for the active mark. On keyboard focus the chart surface draws a 1 px solid v5 focus ring 2 px inside its edge (Highlight under forced colours), never after a mouse press.

Renders one shared chart foundation with a warm-only series palette (no blue in chart series), tabular figures, missing-value dashes, optional forecast caps and utilization tracks, and a View as table toggle exposing the plotted series in an accessible data table with column headers and right-aligned numeric cells. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty data delegates to J3EmptyState. Compact charts omit the header and table toggle. On touch, tapping or dragging inspects marks with pointer capture and Escape cancels a drag. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3chart.md) · [JSON contract](../contracts/j3chart.json) · [Documentation](https://j3w1.github.io/theme/components/j3chart/)
