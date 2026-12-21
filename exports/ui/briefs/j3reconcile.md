# @j3w1/ui 5.0.0-alpha.0 — J3Reconcile brief

Theme 5.0.0-alpha.0 · Finance > Ledger

Import `J3Reconcile` from `@j3w1/ui`.

Tab moves across the footer action buttons (Unlink, Resolve, Confirm match, Find match) in source order; Enter and Space activate the focused J3Button. Secondary and tertiary buttons draw J3Button's 2 px focus ring and primary buttons draw a 1 px focus ring.

Compares outgoing wire and counterpart receipt side cards in a three-column grid around a central status bridge that pairs explicit glyphs (✓ matched, ◐ partial, ○ awaiting, ✕ unmatched) with J3Status (role status) and signed variance J3Money when same-currency amounts differ, never relying on colour alone. Missing records render an explicit placeholder card. State-tinted link lines mix approved v5 roles against color.v5.canvas with zero literal colours; sibling rows separate with color.v5.data-rule (D-073) and the footer separates with color.v5.hairline (D-048). Loading renders a three-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; when both sides are absent, renders the centred finance empty state. Below 720 px viewport or 550 px container width, the two cards stack vertically around the status bridge. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3reconcile.md) · [JSON contract](../contracts/j3reconcile.json) · [Documentation](https://j3w1.github.io/theme/components/j3reconcile/)
