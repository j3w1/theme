---
"@j3w1/ui": minor
---

J3SidebarNav draws the rows of a closed group when the group is first opened, and keeps them after that. A page with a long menu gets lighter; how the menu looks and works stays the same. Two things to know: server-rendered HTML no longer holds the links of closed groups, so link those pages from somewhere else too, and what the item slot holds in a closed group mounts when the group first opens.
