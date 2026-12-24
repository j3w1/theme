---
"@j3w1/ui": patch
---

J3ListRow and J3ActivityRow with an action now give `aria-expanded` and `aria-controls` to their button or link alone; before, the row's outer box carried them too, where they are not allowed. A selector that found them on the row should look at `.j3-row-action`. The last photo of a message with more than four photos is named "Open photo 4 of 6, +2 more", without brackets. The empty strip below the page in J3DocumentViewer is 14 px instead of 16, so a page of the usual length no longer scrolls by 2 px.
