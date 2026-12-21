# @j3w1/ui 5.0.0-alpha.0 — J3CashFlow brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3CashFlow` from `@j3w1/ui`.

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and each period column button (1 px solid v5 focus ring 2 px outside its edge). Focusing a period opens the polite status readout below the chart; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move focus across periods with wrapping, and Enter or Space emits select with the period.

Compares incoming (color.v5.money-in) and outgoing (color.v5.money-out) bars on color.v5.hairline tracks inside a framed v5 canvas card with baseline-aligned In, Out, and Net J3Money totals. Each period button sits inside a listitem wrapper in a named role list and uses a coarse-pointer horizontal J3ScrollArea rail when pointer: coarse is active. Each chart uses one currency (A150): mismatched periods keep their original units and the aggregate displays an em dash named Mixed currencies with one development warning. Incoming and outgoing fields give direction, and their magnitudes are used consistently in bars, totals, period labels, and the semantic J3Table. Browser privacy masks amounts, and the shared first-paint guard hides clear period labels before hydration. Provide a request-scoped J3_PRIVACY_KEY set to true to omit clear financial values from HTTP markup and use the same value for hydration. Loading renders a three-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; empty periods render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3cashflow.md) · [JSON contract](../contracts/j3cashflow.json) · [Documentation](https://j3w1.github.io/theme/components/j3cashflow/)
