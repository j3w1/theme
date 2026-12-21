# @j3w1/ui 5.0.0-alpha.0 — J3Ledger brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3Ledger` from `@j3w1/ui`.

Each movement row is one tab stop (tabindex 0) with a 1 px solid v5 focus ring 2 px outside its edge; pressing Enter or Space emits select for that movement. Evidence links sit in Tab order inside the row with the same 2 px focus ring and emit evidence without triggering select. When height is set and the list overflows, the J3ScrollArea viewport is a tab stop with J3ScrollArea's 3 px inset focus ring.

Renders a framed financial movement ledger with role list named by label (default "Ledger movements") and role listitem per movement. Grouped mode renders sticky day headers on color.v5.strip (D-060) with color.v5.data-rule dividers (D-073) and net day totals excluding declined rows; flat mode renders a single list. Pending and declined rows stay muted in color.v5.rose with neutral or disabled J3Money figures and explicit J3Status glyphs, never colour alone. Evidence links validate evidenceHref through row-url.ts, refusing unsafe schemes and network paths so refused URLs render a button with no href. Loading renders three avatar J3Skeleton blocks with aria-busy; error delegates to J3ErrorState with Retry; empty renders the centred finance zero-state with a color.v5.data-rule hairline. Below 550 px container width, amounts and status pills reflow cleanly under the body column. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3ledger.md) · [JSON contract](../contracts/j3ledger.json) · [Documentation](https://j3w1.github.io/theme/components/j3ledger/)
