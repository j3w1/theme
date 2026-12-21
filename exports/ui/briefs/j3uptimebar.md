# @j3w1/ui 5.0.0-alpha.0 — J3UptimeBar brief

Theme 5.0.0-alpha.0 · Charts > Status

Import `J3UptimeBar` from `@j3w1/ui`.

Tab reaches the View as table toggle button (a tertiary J3Button with a 1 px focus ring offset 2 px outward) and the interactive uptime history surface (role slider, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across checks, announcing check label, state and response time in the polite aria-live tooltip; Enter and Space emit select with the active check and its original index; Escape clears the active readout or cancels a pointer drag. Switching to View as table replaces the bars with an accessible J3Table.

Shows chronological service checks as variable-height bars (100 % height in v5 money-in for up, 70 % in v5 violet for degraded, 40 % in v5 money-out for down, and v5 line for unknown) paired with a dynamic state legend, first/last window labels and overall healthy percentage so status never relies on colour alone. Under forced colours, each state uses distinct fill, hatch, border width and dotted border styling. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3uptimebar.md) · [JSON contract](../contracts/j3uptimebar.json) · [Documentation](https://j3w1.github.io/theme/components/j3uptimebar/)
