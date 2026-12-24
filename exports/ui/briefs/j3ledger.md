# @j3w1/ui 5.0.0-alpha.0 — J3Ledger brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3Ledger` from `@j3w1/ui`.

Each movement row wrapper is a non-focusable listitem; interactive rows expose a named native select button (button.j3-ledger-select) with a 1 px solid v5 focus ring 2 px inside its edge that emits select on Enter or Space. Evidence links and buttons sit independently in Tab order (never nested inside the select button) with a 24 x 24 px hit area and a 1 px solid v5 focus ring 2 px outside their edge, and never trigger select: with an evidence listener Enter (or Space on a button) emits evidence, without one Enter opens the link; evidence with neither a listener nor an allowed address is no tab stop. When height is set and the list overflows, the J3ScrollArea viewport is a tab stop with J3ScrollArea's 3 px inset focus ring and scroll-padding-top so sticky day headers never cover focused controls on Tab or Shift+Tab.

Renders a framed financial movement ledger with role list named by label (default "Ledger movements") and role listitem per movement. Grouped mode renders sticky day headers on color.v5.strip (D-060) with color.v5.data-rule dividers (D-073) and net day totals excluding declined rows; flat mode renders a single list. Pending and declined rows stay muted in color.v5.rose with neutral or disabled J3Money figures and explicit J3Status glyphs, never colour alone. Evidence is a link when evidenceHref passes row-url.ts, a button when only the evidence event is listened to, and plain text with no focus stop when there is neither; a refused URL counts as no address, and a link that opens a new tab says so. Loading renders three avatar J3Skeleton blocks with aria-busy; error delegates to J3ErrorState with Retry; empty renders the centred finance zero-state with a color.v5.data-rule hairline. Below 550 px container width, amounts and status pills reflow cleanly under the body column. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3ledger.md) · [JSON contract](../contracts/j3ledger.json) · [Documentation](https://j3w1.github.io/theme/components/j3ledger/)
