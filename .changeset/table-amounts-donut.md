---
"@j3w1/ui": patch
---

**J3Table and J3DataTable** draw the amounts of a money column at 14 px, as in the v1.38 design. A row whose height comes from its amount is 1 px taller. A J3Money in a `cell` slot now keeps its own size instead of always 12 px; for 12 px, use `size="row"`.

**J3Chart's donut** has v1.38's columns: the legend is wider than the ring, and the chart is lower. When the chart is narrower than 192 px inside, the legend stands below the ring. In the legend the dot is 7 px, the values use the heading colour and line up at the right edge, and the rows stay 24 px high at every text size. A name that does not fit is shortened with "…" and gives way to its value; a value that is wider than its entry ends in "…". The full text stays in the entry's accessible name.

**J3Chart's plot** of a histogram, waterfall, stacked, combo, multi-line or candlestick chart starts 1 px or more further left at the default text size, as in v1.38.
