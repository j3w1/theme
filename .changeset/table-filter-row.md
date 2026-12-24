---
"@j3w1/ui": patch
---

J3DataTable: the filters under the column headers are drawn as in the v1.38 design. The row has the table's 6 px of padding, a text filter is 34 px high with a 32 px clear button, and a select is as wide as its content instead of its column. The row is 16 px taller with a text filter and 6 px with selects only, and its cells no longer paint the canvas colour, apart from the pinned first one. In a narrow table, the count of selected rows takes its own line only on touch screens; with a mouse it stays beside the first button.
