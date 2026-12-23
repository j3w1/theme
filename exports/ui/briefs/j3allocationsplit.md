# @j3w1/ui 5.0.0-alpha.0 — J3AllocationSplit brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3AllocationSplit` from `@j3w1/ui`.

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and each category row button (1 px solid v5 focus ring 2 px outside its edge). ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home and End move focus across category rows with wrapping, highlighting the matching proportional bar segment; Enter and Space emit select with the focused item.

Renders a framed allocation card on v5 canvas with a 1 px v5 control border, total J3Money header, a proportional bar on color.v5.track (A122(3)) with role img naming the breakdown count, and a role list of listitem-wrapped category row buttons showing dot, label, share percentage, and J3Money figure. Segment and dot colours accept only the six approved v1.38 role names (money-in, gold, violet, rose, accent, heading, also the default cycle order; no blue) and fall back to the cycle order for any other string so zero CSS colour injection is possible. Each allocation uses one currency (A150): mismatched items keep their own units, show an em dash for the total with the accessible name Mixed currencies, and trigger one development warning. Bar widths and shares use absolute magnitudes while totals and rows preserve signed amounts. View as table toggles to a semantic J3Table. Browser privacy masks figures and table amount cells. To omit the clear figures from HTTP markup, provide a request-scoped J3_PRIVACY_KEY set to true and use the same value for hydration. Loading renders a four-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; empty or all-zero items render the hairline empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3allocationsplit.md) · [JSON contract](../contracts/j3allocationsplit.json) · [Documentation](https://j3w1.github.io/theme/components/j3allocationsplit/)
