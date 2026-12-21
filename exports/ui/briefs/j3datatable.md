# @j3w1/ui 5.0.0-alpha.0 — J3DataTable brief

Theme 5.0.0-alpha.0 · Data display > Tables

Import `J3DataTable` from `@j3w1/ui`.

Tab moves in source order through the toolbar J3SearchField (when filterable without inline column filters), the Show numbers J3Switch, any actions-slot controls, bulk-bar actions (Apply and Clear selection when rows are selected), inline column filters (when columns declare filter), the select-all J3Checkbox, sortable column header buttons (Enter and Space toggle ascending/descending order and update aria-sort), enabled row checkboxes, and the private internal pagination buttons (Previous, page numbers and Next when pageSize produces more than one page). Controls inside the table draw a 1 px solid v5 focus ring 3 px inside their edge; pagination buttons draw a 1 px solid v5 focus ring 1 px inside their edge. Disabled rows and their checkboxes are skipped.

Composes J3Table with client-side searching, inline per-column filtering (J3Select for option arrays, J3TextField for text filters), Show numbers toggle, sortable headers (arrow ↑/↓ placed on the side away from the alignment edge: left of numeric headers, right of text headers, with zero horizontal inset), match highlighting via J3Match (preserving original spelling and accent/case-insensitive word matching), multi-row selection with an indeterminate header checkbox targeting only enabled filtered rows, a bulk bar reporting the pluralized selected count with Apply and Clear selection actions, and client-side pagination through a private internal nav (not exported; removal trigger C2-09 #389 J3Pagination; switches to Load more on coarse pointers). Interactive non-disabled rows lift to v5 hover under hover pointers; disabled rows (row.disabled true) keep their rest look under the pointer with aria-disabled="true" and disabled checkboxes (A31). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3datatable.md) · [JSON contract](../contracts/j3datatable.json) · [Documentation](https://j3w1.github.io/theme/components/j3datatable/)
