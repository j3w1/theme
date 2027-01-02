# @j3w1/ui 5.8.1 — J3VirtualList brief

Theme 5.8.1 · Data display > Lists

Import `J3VirtualList` from `@j3w1/ui`.

The list scrolls inside J3ScrollArea: when the rows overflow, its viewport is one tab stop and arrow keys, Page Up, Page Down, Home, End and Space scroll it natively. Rows add no tab stops of their own.

Draws only the visible rows plus the overscan on each side, each placed at its index times itemHeight (26 px by default). The rows form a list; each row is a listitem with aria-setsize and aria-posinset for its place in the whole list, so assistive technology reports the full count. The scroll region is named by label (default "Rows"); give each list its own. It is 240 px tall unless the height prop or your CSS sizes it (height: 100% inside a sized parent, a grid cell or a flex row, or flex: 1 in a column); before it can measure (on the server) the window assumes that height or 240 px. Rows are keyed by itemKey, else the item's id, else the index. A 1 px v5 track frame counts in that height, and 12 px stay free at the end of the viewport. Rows have no stripes and no lines between them. An empty list shows the empty slot (default "No items") and no list role. Selection follows the provider and defaults to on for content. The component is not generic: items and the item slot's item are typed unknown, so cast the item to your row type inside the slot. Row content starts at the top of the row; to centre it, set height: 100%, display: flex and align-items: center on the slot element. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

[Example and API](../components/j3virtuallist.md) · [JSON contract](../contracts/j3virtuallist.json) · [Documentation](https://j3w1.github.io/theme/components/j3virtuallist/)
