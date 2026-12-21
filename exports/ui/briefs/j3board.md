# @j3w1/ui 5.0.0-alpha.0 — J3Board brief

Theme 5.0.0-alpha.0 · Data display > Lists

Import `J3Board` from `@j3w1/ui`.

Each enabled task card is a native tertiary J3Button in source order drawing J3Button's 1 px v5 focus ring at 2 px offset on keyboard focus only. Pressing ArrowLeft or ArrowRight moves the focused task to the adjacent column when capacity allows, emits move and update:columns, announces the result in the role status live region, and restores focus to the moved task. Focus after a move follows the card by its id. Give every task a unique id (or keep the same object when you re-sort); two tasks with the same id can't be told apart. Pressing Escape during a pointer drag cancels the drag without moving, announces the cancellation in the role status live region, and returns focus to the dragged card or its column. On coarse pointers, per-task ← and → buttons provide single-tap column moves without dragging and are disabled at the first or last column.

Renders a role group container named by label (default "Work board") with stage sections carrying bold 13 / 18 px heading titles over a 1 px v5 line rule and a J3Status count chip (warning at or above limit, idle below limit, formatted with en-US grouping as n or n / limit). Empty stages render a "No tasks" note, and a trailing role status live region announces guidance, capacity refusals ("<column> is at its limit.") and completed moves ("<task> moved to <column>."). On coarse pointers, columns snap inside a horizontal J3ScrollArea rail while task buttons switch touch-action to pan-x pan-y pinch-zoom so scrolling stays smooth. disabled and enclosing disabled fieldsets lock all keyboard moves, drags and move buttons with 38 % opacity and not-allowed cursors. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3board.md) · [JSON contract](../contracts/j3board.json) · [Documentation](https://j3w1.github.io/theme/components/j3board/)
