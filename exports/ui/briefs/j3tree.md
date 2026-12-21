# @j3w1/ui 5.0.0-alpha.0 — J3Tree brief

Theme 5.0.0-alpha.0 · Navigation > In the page

Import `J3Tree` from `@j3w1/ui`.

The tree is one tab stop: the focused or first enabled row. ArrowDown and ArrowUp move focus through visible enabled rows with wrapping, skipping disabled nodes, without changing selection; Home and End jump to the first and last enabled visible row. ArrowRight expands a collapsed branch or enters its first enabled child; ArrowLeft collapses an expanded branch or returns to its nearest enabled ancestor. Enter and Space activate the focused row to select it (and toggle expansion on branches). Tab leaves the tree.

Renders role="tree" (named by label or aria-labelledby, defaulting to "Folders") containing native button role="treeitem" rows with aria-level, aria-selected, aria-expanded on branches only, and 14 px per-level logical inline-start indentation from an 8 px base. Branch nodes show an 8 x 10 px solid triangle (aria-hidden) in v5 muted when closed that rotates 90 deg and turns v5 active red when open (decision 108); leaf nodes show a 14 px file J3Icon inheriting row ink. Selected rows expose aria-selected="true" and draw bold v5 heading text on the #0d0707 v5 hover lift (keeping the file icon on leaves, never a checkmark); hovering enabled rows lifts to v5 hover and v5 heading ink on hover-capable pointers. Disabled nodes fade to 38 % with cursor not-allowed, no hover lift, and cannot be activated or reached by arrow navigation. Passing query filters branches using accent- and case-folded matching, auto-expands matching ancestors, and highlights matched characters in bold v5 heading ink. Keyboard focus draws a 1 px solid v5 focus ring 3 px inside the row, never after a mouse press; under forced colours, focus rings and open triangles use Highlight, and selected rows use Highlight with HighlightText ink, triangle and inset focus ring. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3tree.md) · [JSON contract](../contracts/j3tree.json) · [Documentation](https://j3w1.github.io/theme/components/j3tree/)
