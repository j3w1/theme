---
"@j3w1/ui": minor
---

`J3ScrollArea`, `J3Panel`, and `J3SidebarNav` accept a `refreshing` prop (default `false`) so an open pane with a `scrollKey` keeps its scroll place while its content is emptied and refilled in place. Also fixes smooth `toTop()` and hidden/replaced scrolling-element edge cases in scroll memory.
