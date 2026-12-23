# @j3w1/ui 5.0.0-alpha.0 — J3Heatmap brief

Theme 5.0.0-alpha.0 · Charts > Comparisons

Import `J3Heatmap` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive heatmap surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across plotted cells, announcing each reading in the polite aria-live tooltip; Enter and Space emit select with the active item and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the heatmap with an accessible J3Table.

Renders an hour-by-weekday activity grid (default 24 columns in column-major order with Mon–Sun row labels and a Low–High gradient scale) or, with calendar true, a 7-column Sun–Sat calendar grid supporting leading blank offset days, positive/negative colour-mix intensity fills on approved v5 roles (money-in, money-out, rose, track, canvas), and masked mode hiding values behind ••••. Under forced colours, cells switch to distinct cross-hatch patterns and borders so intensity never relies on colour alone. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3heatmap.md) · [JSON contract](../contracts/j3heatmap.json) · [Documentation](https://j3w1.github.io/theme/components/j3heatmap/)
