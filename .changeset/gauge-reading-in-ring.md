---
"@j3w1/ui": patch
---

**J3Chart's gauge** shows its reading inside the ring again, as in the v1.38 design, and the ring stands at the left instead of in the middle. The gauge shows the item's `detail`, or the value and the maximum when there is none, no longer both; screen readers still get both. A text of more than 20 characters (a Chinese character counts as two) wraps below the ring. A gauge without a value and without a detail shows one dash instead of two. The classes `j3-chart-gauge-reading` and `j3-chart-gauge-detail` are gone.

The lines of a **horizontal bar chart** (`type="hbar"`) are 18 px high, so a name that wraps has the design's spacing.
