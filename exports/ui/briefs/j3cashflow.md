# @j3w1/ui 5.0.0-alpha.0 — J3CashFlow brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3CashFlow` from `@j3w1/ui`.

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and each period column button (1 px solid v5 focus ring 2 px outside its edge). Focusing a period opens the polite status readout below the chart; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move focus across periods with wrapping, and Enter or Space emits select with the period.

Compares incoming (color.v5.money-in) and outgoing (color.v5.money-out) bars on color.v5.hairline tracks inside a framed v5 canvas card with baseline-aligned In, Out, and Net J3Money totals. Each period button sits inside a listitem wrapper in a named role list and uses a coarse-pointer horizontal J3ScrollArea rail when pointer: coarse is active. View as table toggles to a semantic J3Table; under privacy mode (J3_PRIVACY_KEY or usePrivacyMode), totals, inspect status amounts, period aria-labels, and table cells mask amounts in both DOM and SSR so raw figures never leak. Loading renders a three-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; empty periods render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3cashflow.md) · [JSON contract](../contracts/j3cashflow.json) · [Documentation](https://j3w1.github.io/theme/components/j3cashflow/)
