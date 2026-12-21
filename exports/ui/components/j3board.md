# @j3w1/ui 5.0.0-alpha.0 — J3Board

Theme 5.0.0-alpha.0 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3board/)

Move tasks across work stages with a limit on each queue.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Board, type J3BoardColumn } from "@j3w1/ui";

const columns = ref<J3BoardColumn[]>([
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
  { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
]);
</script>

<template>
  <J3Board label="Release work" v-model:columns="columns" />
</template>
```

## Usage

Drag a task or focus it and press an arrow key. A full stage refuses another task.

### On phones

Swipe between snapping columns. Use a task control to move work without dragging.

## States

- At capacity
- Read only

## Keyboard

Each enabled task card is a native tertiary J3Button in source order drawing J3Button's 1 px v5 focus ring at 2 px offset on keyboard focus only. Pressing ArrowLeft or ArrowRight moves the focused task to the adjacent column when capacity allows, emits move and update:columns, announces the result in the role status live region, and restores focus to the moved task. Focus after a move follows the card by its id. Give every task a unique id (or keep the same object when you re-sort); two tasks with the same id can't be told apart. Pressing Escape during a pointer drag cancels the drag without moving, announces the cancellation in the role status live region, and returns focus to the dragged card or its column. On coarse pointers, per-task ← and → buttons provide single-tap column moves without dragging and are disabled at the first or last column.

## Accessibility

Renders a role group container named by label (default "Work board") with stage sections carrying bold 13 / 18 px heading titles over a 1 px v5 line rule and a J3Status count chip (warning at or above limit, idle below limit, formatted with en-US grouping as n or n / limit). Empty stages render a "No tasks" note, and a trailing role status live region announces guidance, capacity refusals ("<column> is at its limit.") and completed moves ("<task> moved to <column>."). On coarse pointers, columns snap inside a horizontal J3ScrollArea rail while task buttons switch touch-action to pan-x pan-y pinch-zoom so scrolling stays smooth. disabled and enclosing disabled fieldsets lock all keyboard moves, drags and move buttons with 38 % opacity and not-allowed cursors. Selection follows the provider and defaults to on for content.

## Focus ring

- Each enabled task button (and each enabled ←/→ move button on coarse pointers): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `columns` | `readonly J3BoardColumn[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `move` | `payload: J3BoardMovePayload` |
| `update:columns` | `columns: J3BoardColumn[]` |

## Tokens

- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
