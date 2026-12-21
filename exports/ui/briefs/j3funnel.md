# @j3w1/ui 5.0.0-alpha.0 — J3Funnel brief

Theme 5.0.0-alpha.0 · Charts > Flows and pipelines

Import `J3Funnel` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive funnel surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across stages, announcing stage name, count and conversion share in the polite aria-live tooltip; Enter and Space emit select with the active stage item and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the funnel with an accessible J3Table.

Displays centred stage bars scaled against the first stage's cohort count alongside tabular stage totals in v5 heading and conversion percentages in v5 subtle, with each percentage based on the first stage in both the live readout and accessible table. Active stages lift onto v5 hover and highlight their bar in v5 money-in (Highlight under forced colours). Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3funnel.md) · [JSON contract](../contracts/j3funnel.json) · [Documentation](https://j3w1.github.io/theme/components/j3funnel/)
