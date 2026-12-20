# @j3w1/ui 5.0.0-alpha.0 — J3EditorSearch brief

Theme 5.0.0-alpha.0 · Developer tools > Code

Import `J3EditorSearch` from `@j3w1/ui`.

Tab moves through the Replace disclosure toggle, the Find input, the Aa / ab / .* mode toggle buttons, Previous match, Next match, Close search, and when expanded the Replace input, Replace and All buttons. Inside the Find input, Enter emits next, Shift+Enter emits previous, and Escape stops propagation and emits close. Inside the Replace input, Enter emits replace when matches exist and Escape emits close.

Compact find-and-replace bar on v5 canvas with a 1 px v5 tool-frame border (D-075), 3 px padding and a flush 30 x 30 px top-right close button (40 px end inset on coarse pointers). The disclosure button exposes aria-expanded and links to the expanded replace row with aria-controls (useId). The Find and Replace J3TextField inputs keep visually hidden labels for screen readers; when a non-empty query has zero matches, the Find box border turns v5 active red and the polite live match counter announces "No results" in bold danger text instead of "X of Y". Mode buttons expose aria-pressed and adopt the D-062 pressed toggle fill (v5 select, v5 on-hover, v5 on-press) with bold heading text. Previous, Next, Replace and All disable cleanly when count is zero. Selection defaults to off for bar chrome while the inputs remain selectable.

[Example and API](../components/j3editorsearch.md) · [JSON contract](../contracts/j3editorsearch.json) · [Documentation](https://j3w1.github.io/theme/components/j3editorsearch/)
