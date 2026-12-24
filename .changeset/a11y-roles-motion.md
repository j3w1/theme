---
"@j3w1/ui": patch
---

Reduced motion now also reaches `::before` and `::after`, such as the scroll bar's thumb. In J3FileBrowser the tablist owns only its tabs and the grid only its rows; the tablist is now an empty element that names its tabs with `aria-owns`, so a selector such as `[role=tablist] [role=tab]` finds nothing and should become `[role=tab]`. The button of J3DocsSearch is always named "Search Ctrl K", as it reads; `title` now names only the dialog and its field, so a test that finds the button by the title should use the new name. J3DocumentCard no longer sets `aria-selected`, which its element may not carry; a selected card holds the visually hidden word "Selected" instead, so a test or script that read the attribute should use the `j3-doc-card--selected` class.
