---
"@j3w1/ui": patch
---

Reduced motion now also reaches `::before` and `::after`, such as the scroll bar's thumb. In J3FileBrowser the tablist owns only its tabs and the grid only its rows. J3DocsSearch hides its key cap from screen readers, so its name matches its visible label. J3DocumentCard no longer sets `aria-selected`, which its element may not carry; a selected card holds the visually hidden word "Selected" instead, so a test or script that read the attribute should use the `j3-doc-card--selected` class.
