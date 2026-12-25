---
"@j3w1/ui": minor
---

J3SidebarNav with a `scrollKey` also remembers which groups are open, for each page of the browser history and after a reload. Browsers without the Navigation API keep the old behaviour. Saving a scroll position (J3SidebarNav, J3Panel, J3ScrollArea) no longer erases the app's own Navigation API state.
