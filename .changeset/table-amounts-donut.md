---
"@j3w1/ui": patch
---

J3Table draws the amounts of a money column at 14 px, as in the v1.38 design; each such row is 1 px taller. For 12 px, use J3Money with `size="row"` in the `cell` slot. J3Chart's donut has v1.38's columns: the legend is wider than the ring, and the chart is lower. When the chart is narrower than 192 px inside, the legend stands below the ring. The legend's values line up at the right edge, its rows stay 24 px high at every text size, and a name that does not fit ends in "…". The plot of a histogram, waterfall, stacked, combo, multi-line or candlestick chart starts 1 px or more further left at the default text size, as in v1.38.
