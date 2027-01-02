# @j3w1/ui 5.8.1 — J3DocumentGallery brief

Theme 5.8.1 · Documents and media > Files

Import `J3DocumentGallery` from `@j3w1/ui`.

Tab moves across the filter J3SearchField, Type and Status J3Select triggers, grid/list J3Segmented control, any active bulk selection actions (Compare selected and Clear), the J3ScrollArea viewport when rows overflow, and the rendered document cards. Inside the gallery grid, ArrowLeft, ArrowRight, ArrowUp and ArrowDown move focus across cards while scrolling the viewport; Enter opens the focused document and Space toggles selection.

Wraps a toolbar (J3SearchField with live match count, Type and Status J3Select filters, and grid/list J3Segmented switcher), an optional polite bulk-action bar (role status showing the selected count, Compare selected disabled until two or more records are chosen, and Clear), a virtualized J3ScrollArea window (border color.v5.data-rule on color.v5.raised with always-visible scrollbar gutter and ResizeObserver column/row calculation supporting 500+ documents), a J3EmptyState when no documents match, and a footer summary inside J3Card. Loading renders a two-line J3Skeleton and error renders J3ErrorState with a Retry button emitting retry. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3documentgallery.md) · [JSON contract](../contracts/j3documentgallery.json) · [Documentation](https://j3w1.github.io/theme/components/j3documentgallery/)
