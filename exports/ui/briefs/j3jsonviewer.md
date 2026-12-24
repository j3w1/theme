# @j3w1/ui 5.0.0-alpha.0 — J3JsonViewer brief

Theme 5.0.0-alpha.0 · Developer tools > Runtime

Import `J3JsonViewer` from `@j3w1/ui`.

Roving tabindex keeps the tree as one tab stop on the active treeitem row (plus the visible Copy $ or Copy path button when copyable is true). ArrowDown and ArrowUp move between visible tree rows; Home and End jump to the first and last rows; ArrowRight expands a collapsed branch or moves to its first child; ArrowLeft collapses an expanded branch or moves to its parent; Enter and Space select the row and toggle branches.

Exposes role tree named by label (default "JSON") with role treeitem rows carrying aria-level, aria-posinset, aria-setsize, aria-selected, aria-expanded on collapsible branches, and an owned role group linking each expanded branch to its direct children (pure closing-brace lines are aria-hidden). Renders on v5 canvas in a 1 px v5 line frame (up to 480 px, horizontally scrollable under the kit scrollbar for long literals; on touch each branch arrow has a 24 px target) with 12 / 19 px mono text (D-061 rem products), 22 px minimum row height, 16 px indentation per level and syntax roles for properties, strings, numbers, brackets, operators and sky boolean/null keywords. Circular references render safely as "[Circular]". Copy $ stays available on the root (expanded or collapsed) and Copy path appears on the selected nested row. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3jsonviewer.md) · [JSON contract](../contracts/j3jsonviewer.json) · [Documentation](https://j3w1.github.io/theme/components/j3jsonviewer/)
