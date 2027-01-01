---
"@j3w1/ui": minor
---

- Wrap stacked table headers on touch screens while keeping sorting and filtering available.
- Let chat unread counts, text fields and add-ons, and graph edge-label boxes accommodate larger text. Plain text fields still start at 24 px.
- Use the same bright label colour for standalone text fields and textareas.
- Use “No observations” for empty charts and operations plots.
- Set `showNumbersToggle` to `false` to hide the data table's row-number switch. `showNumbers` still controls the numbered column.
- `J3Status` now defaults to “Waiting” instead of “Waiting on j3w1” and supports `state="blocked"` with the word “Blocked” and a cross glyph. Custom labels still take precedence.
