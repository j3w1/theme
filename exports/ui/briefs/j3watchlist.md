# @j3w1/ui 5.0.0-alpha.0 — J3Watchlist brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3Watchlist` from `@j3w1/ui`.

Tab moves from the active J3Tabs market filter tab (ArrowLeft, ArrowRight, Home and End switch between Watchlist, Gainers, Losers and All with roving tabindex and a 1 px focus ring inset by 3 px) to each interactive J3AssetRow button in displayed order (Enter or Space emits select with a 1 px focus ring offset 2 px outward). In the error state, the J3ErrorState Retry button is reachable by Tab.

Framed market watchlist card on v5 canvas with a 1 px v5 control border and container-type inline-size. Summary tiles display public quotes without privacy masking. Omit private values or mask them before passing them to the watchlist. Displays up to three market summary tiles (3 columns above 300 px container width, collapsing to single-column rows at or below 300 px) with tabular figures and optional J3Status change pills, a filter bar pairing J3Tabs (named "Market filter") with a tabular freshness timestamp (color.v5.gold warning when stale), and filtered J3AssetRow items (Watchlist filters watched !== false, Gainers sorts positive changePct descending, Losers sorts negative changePct ascending, All shows every valid item). When the active tab has no matching items, renders the centred finance zero-state; loading delegates to a 3-line J3Skeleton with aria-busy and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3watchlist.md) · [JSON contract](../contracts/j3watchlist.json) · [Documentation](https://j3w1.github.io/theme/components/j3watchlist/)
