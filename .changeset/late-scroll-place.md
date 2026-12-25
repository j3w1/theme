---
"@j3w1/ui": patch
---

J3ScrollArea, J3Panel and J3SidebarNav with a `scrollKey` go to the saved scroll place as soon as their content has room for it, also when it arrives later than 1.5 seconds after opening. A quick refresh of the content, or an app that replaces `history.state`, no longer loses the place.
