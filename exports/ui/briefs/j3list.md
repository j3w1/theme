# @j3w1/ui 5.0.0-alpha.0 — J3List brief

Theme 5.0.0-alpha.0 · Data display > Lists

Import `J3List` from `@j3w1/ui`.

A non-sortable list adds no tab stop of its own; interactive rows provide their own tab stops. When sortable is true, each item begins with a tertiary J3Button reorder grip (tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge): ArrowUp and ArrowDown move the item immediately (clamped to bounds, preserving focus on the moved item's grip across keyed items and in-place mutations), Space or Enter grabs and drops an item while ArrowUp and ArrowDown move the highlighted drop target and Escape (or blur) cancels without emitting, Escape also cancels an active pointer drag, and polite aria-live status announcements report grab, move, drop and cancel actions.

Renders a short vertical collection of rows (skipping sparse array holes cleanly), delegating its default empty state to J3EmptyState (title from empty prop or "No items", replaceable via the empty slot). When neither default nor item slot is provided, each item renders as a J3ListRow keyed by id, key, or index and emits select on activation. Rows inside J3List take 26 px min-height, 4 / 8 px padding (12 px end padding inside a J3ScrollArea with a gutter), 12 / 18 px mono text (D-061 rem product), no resting row dividers, v5 hover lift on clickable rows, bold v5 heading text and v5 bright leading icons on active rows, and 38 % opacity with a 1 px v5 disabled border, not-allowed cursor, and no hover lift on disabled rows (A31). Sortable rows highlight the drop target with v5 selected fill (Highlight/HighlightText with matching grip and focus-ring contrast under forced colours) and cancel an active pointer drag cleanly—releasing pointer capture—if items mutate externally mid-drag. Selection follows the provider (forwarded to default rows and empty state) and defaults to on for content.

[Example and API](../components/j3list.md) · [JSON contract](../contracts/j3list.json) · [Documentation](https://j3w1.github.io/theme/components/j3list/)
