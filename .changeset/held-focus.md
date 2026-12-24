---
"@j3w1/ui": patch
---

- `J3Chart`, `J3Code` and `J3FileInput`: a table view, a code panel or a shortened file name keeps the focus when it stops being a tab stop, for example after a resize. The focus was lost to the page.
- `J3ScrollArea`: an area that has the focus also keeps it after a change of window.
