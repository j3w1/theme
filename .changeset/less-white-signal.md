---
"@j3w1/ui": patch
---

Make rose (`color.v5.text`) the default text colour across `@j3w1/ui` and reserve near-white (`color.v5.heading`) for titles, current/selected/hovered/pressed items, and filled-surface contrast exceptions. `J3FileBrowser` parent folders now rest in rose and turn near-white only on hover or press, and `tone="bright"` on `J3Text`, `J3Chip`, and `J3Status` now renders `color.v5.bright` (`#ffa2a7`) instead of `color.v5.heading`.
