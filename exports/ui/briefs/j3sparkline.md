# @j3w1/ui 5.0.0-alpha.0 — J3Sparkline brief

Theme 5.0.0-alpha.0 · Charts > Trends

Import `J3Sparkline` from `@j3w1/ui`.

The sparkline surface (role slider) is one tab stop. ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End step across samples with polite aria-live readouts, Enter or Space emits select, and Escape cancels an active drag or cursor. Keyboard focus draws a 1 px solid v5 focus ring 2 px inside its edge (Highlight under forced colours), never after a mouse press.

Compact inline trend chart delegating to J3Chart in compact mode (170 px max width, 44 px plot height) for line or bar sparklines with warm approved v5 series roles (optional color prop and item overrides restricted to approved v5 role keys; arbitrary CSS colours ignored), single-point resting markers, overflow-safe negative/non-finite handling, forced-colors legibility, and state delegation to J3Skeleton (loading), J3ErrorState (error with Retry forwarding retry), and J3EmptyState (empty). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3sparkline.md) · [JSON contract](../contracts/j3sparkline.json) · [Documentation](https://j3w1.github.io/theme/components/j3sparkline/)
