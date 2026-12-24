---
"@j3w1/ui": patch
---

The ids that `J3SidebarNav`, `J3CommandPalette`, `J3Graph` and `J3SheetViewer` give their parts can no longer match an id that Vue makes inside an async component. In a server-rendered page a group's button could point at the wrong element.
