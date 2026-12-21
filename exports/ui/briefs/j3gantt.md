# @j3w1/ui 5.0.0-alpha.0 — J3Gantt brief

Theme 5.0.0-alpha.0 · Charts > Schedules

Import `J3Gantt` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive schedule surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across tasks, announcing label, window and completion in the polite aria-live tooltip; Enter and Space emit select with the active task and its original index; Escape clears the active readout or cancels a pointer drag. On coarse pointers, the schedule wraps in a horizontal J3ScrollArea whose viewport is keyboard-scrollable with a 3 px inset focus ring while task labels stay pinned sticky at the start edge.

Plots tasks along one shared schedule scale (explicit max or O(n) maximum task end) with v5 rose planned windows, v5 money-in completion fills, an optional v5 heading today marker edged in v5 canvas, a Complete/Planned/Today legend key, and a View as table toggle exposing tasks in J3Table. Inverted start/end pairs normalise safely and completion ratios clamp to 0–100 %. Under forced colours, tracks, planned bars, completion fills and the today line remain distinct in system colours. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3gantt.md) · [JSON contract](../contracts/j3gantt.json) · [Documentation](https://j3w1.github.io/theme/components/j3gantt/)
