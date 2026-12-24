---
"@j3w1/ui": patch
---

- `J3DocumentViewer`, `J3ImageViewer`, `J3SheetViewer` and `J3TextViewer`: in full screen inside a dialog or drawer, Tab stays in the viewer. It could reach the close button of the dialog behind.
- Dialogs and drawers leave a Tab alone that something inside them has already used, such as the cells of a spreadsheet.
- `J3ScrollArea`: an area that has the focus keeps it when its content starts to fit, for example when a viewer goes full screen or the window grows. The focus was lost to the page.
