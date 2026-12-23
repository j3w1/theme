# @j3w1/ui 5.0.0-alpha.0 — J3ShortcutsDialog brief

Theme 5.0.0-alpha.0 · Overlays > Dialogs

Import `J3ShortcutsDialog` from `@j3w1/ui`.

A J3Dialog: closed, it adds no tab stop. Open it from a visible control through v-model:open; it registers no key of its own, so an app that opens it with ? listens for that key and ignores it while the reader types in a field. Opening moves focus to the Close button; Tab and Shift+Tab stay inside, between Close and, when the rows scroll, the row list, which arrow keys, Page Up, Page Down, Home and End scroll. Escape, a press on the backdrop and Close dismiss it (persistent leaves only Close) and focus returns to the control that opened it.

Lists keyboard shortcuts in a modal J3Dialog named by its title, Keyboard shortcuts unless one is given. Each item is one row, at least 24 px tall and 2 px from the next, in 12 / 18 px v5 text that follows the reader's text size: the label at the start, then its keys at the row's end, one J3Kbd per physical key, 4 px apart and at least 16 px from the label. A long label wraps, and keys that would take more than 60 % of the row wrap under each other at the row's end, so nothing is cut on a phone or at 200 % text; many rows scroll inside the dialog. Like v1.38 it draws neither group headings nor a filter field: pass the items to show, and say in the title when they are filtered. The rows only describe shortcuts, they run nothing: keep every action reachable from a visible control too. Selection follows the provider and defaults to on for the labels; the key caps are chrome and stay off.

[Example and API](../components/j3shortcutsdialog.md) · [JSON contract](../contracts/j3shortcutsdialog.json) · [Documentation](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
