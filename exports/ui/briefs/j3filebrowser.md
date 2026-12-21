# @j3w1/ui 5.0.0-alpha.0 — J3FileBrowser brief

Theme 5.0.0-alpha.0 · Documents and media > Files

Import `J3FileBrowser` from `@j3w1/ui`.

In classic mode, Tab moves through any pinned place buttons, the J3Tree folder stop (arrow keys navigate and expand/collapse branches, Enter opens), and the J3Splitter divider. In explorer mode, Tab moves through window tabs (ArrowLeft/ArrowRight switch tabs), Back/Forward/Up/Refresh buttons, clickable breadcrumb segments, command bar menus and actions, navigation pane places and folders, sortable column headers, collapsible date groups, and file rows (ArrowUp/ArrowDown move between rows, Enter/Space select, double-click opens); pressing Backspace navigates up to the parent folder.

Supports two layouts: classic tree-and-detail view inside J3Splitter (30 % initial split, stacking on narrow screens, optional Pinned places list, treeLabel, bar slot, detail slot with J3EmptyState fallback, and polite status footer) and Windows 11-style Explorer mode (explorer true) with a tablist with Close and New tab buttons, Back/Forward/Up/Refresh controls with themed J3Tooltip hints (no native title attributes), clickable Address breadcrumbs (aria-current="location" on the current segment), a scrollable command toolbar with J3Menu triggers (New, Sort, View) and selection-gated actions (Cut, Copy, Paste, Rename, Share, Delete), a collapsible Navigation pane (Locations with color.v5.select current highlight, Folders J3Tree, and Pinned items), a role grid details view with sortable aria-sort columns, pointer-capture resizable separators (Escape cancels), collapsible date groups (aria-expanded), D-079/D-080 selected rows (color.v5.explorer-selected fill and color.v5.explorer-selected-border frame), and a status bar. Container queries hide the navigation pane at 720 px and hide the Type column and resize handles at 480 px. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3filebrowser.md) · [JSON contract](../contracts/j3filebrowser.json) · [Documentation](https://j3w1.github.io/theme/components/j3filebrowser/)
