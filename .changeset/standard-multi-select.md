---
"@j3w1/ui": minor
---

- Add standard optional multi-select (`multiSelect`, off by default, backed by `useMultiSelect`) across `J3List`/`J3ListRow`, `J3Table` (including `stack` card mode), `J3DataTable` (`selectRows` kept as alias), `J3VirtualList`, `J3FileBrowser` (`v-model:selectedIds`), `J3MessageList` (`selection` kept as alias), and `J3DocumentGallery`, with hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges (including off-DOM virtualised rows), Escape/Done exit, polite `aria-live` count announcements, filtered "Select all", and automatic pruning of hidden selected rows (D-100).
- Behaviour change: `J3MessageList` (`selection` / `multiSelect`) and `J3DataTable` (`selectRows` / `multiSelect`) now keep checkboxes hidden at rest on both mouse and touch (touch long-press starts selection mode) and prune hidden selected rows when filters narrow the list (emitting `update:selected` and announcing the updated count).
- Draw a label-less `J3Checkbox`'s keyboard `:focus-visible` ring flush on its 16 px box (`outline-offset: -4px`; `#e53935` unchecked, `#f4eeee` checked/mixed) so it does not read as a second concentric square, with no focus frame on plain mouse press.
- Fix flat `J3SidebarNav` items with a leading `J3Icon` so they use `--v5-size-space-8` column-gap by default (`0px` unchanged for rows without icons).
