---
"@j3w1/ui": patch
---

J3ListRow and J3ActivityRow with an action now give `aria-expanded` and `aria-controls` to their button or link alone; before, the row's outer box carried them too, where they are not allowed. A selector that found them on the row should look at `.j3-row-action`. The last photo of a message with more than four photos is named "Open photo 4 of 6, +2 more", without brackets. When the mouse wheel sticks at the end of a scroll area on a page that scrolls as a whole, the page now moves on; before, this worked only inside another scroll area.
