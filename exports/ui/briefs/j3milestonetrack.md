# @j3w1/ui 5.0.0-alpha.0 — J3MilestoneTrack brief

Theme 5.0.0-alpha.0 · Charts > Schedules

Import `J3MilestoneTrack` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive milestone track surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across stops, announcing stop name, arrival or ETA, planned date and delay in the polite aria-live tooltip; Enter and Space emit select with the active stop and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the rows with an accessible J3Table.

Lists shipment stops with a plain J3Status glyph and word (Arrived when actual is set, else ETA), bold v5 heading stop name, planned date in v5 subtle, actual or ETA date, and signed delay counts in v5 money-out so schedule slippage never relies on colour alone. Narrow containers below 280 px reflow the status chip cleanly onto its own row without horizontal overflow. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3milestonetrack.md) · [JSON contract](../contracts/j3milestonetrack.json) · [Documentation](https://j3w1.github.io/theme/components/j3milestonetrack/)
