# @j3w1/ui 5.0.0-alpha.0 — J3List brief

Theme 4.0.0 · Data display > Lists

Import `J3List` from `@j3w1/ui`.

A non-sortable list adds no tab stop of its own; interactive rows provide their own tab stops. When sortable is true, each item begins with a tertiary J3Button reorder grip (tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge): ArrowUp moves the item up one slot, ArrowDown moves it down one slot (clamped to bounds, preserving focus on the moved item's grip), and Escape cancels an active pointer drag.

Renders a short vertical collection of rows, delegating its default empty state to J3EmptyState (title from empty prop or "No items", replaceable via the empty slot). When neither default nor item slot is provided, each item renders as a J3ListRow keyed by id, key, or index and emits select on activation. Rows inside J3List take 26 px min-height, 4 / 8 px padding (12 px end padding inside a J3ScrollArea with a gutter), 12 / 18 px mono text (D-061 rem product), no resting row dividers, v5 hover lift on clickable rows, bold v5 heading text and v5 bright leading icons on active rows, and 38 % opacity with a 1 px v5 disabled border, not-allowed cursor, and no hover lift on disabled rows (A31). Sortable rows highlight the drop target with v5 selected fill. Selection follows the provider (forwarded to default rows and empty state) and defaults to on for content.

[Example and API](../components/j3list.md) · [JSON contract](../contracts/j3list.json) · [Documentation](https://j3w1.github.io/theme/components/j3list/)
