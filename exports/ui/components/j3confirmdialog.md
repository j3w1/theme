# @j3w1/ui 5.0.0-alpha.0 — J3ConfirmDialog

Theme 5.0.0-alpha.0 · Overlays > Dialogs

[Documentation](https://j3w1.github.io/theme/components/j3confirmdialog/)

Ask for confirmation before discarding work.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Cluster, J3ConfirmDialog, J3Stack, J3Text } from "@j3w1/ui";

const visible = ref(false);
const deleting = ref(false);
const status = ref("Pending");
// Plain HTML attributes reach the text element: screen readers announce each new status.
const live = { role: "status" };
const ask = computed(() => deleting.value
  ? { title: "Delete workspace?", message: "Deleting this workspace removes all draft artifacts. This is a simulation.", confirm: "Delete workspace" }
  : { title: "Publish v5.0.0?", message: "Create a simulated release.", confirm: "Publish" });

function review(danger: boolean): void {
  deleting.value = danger;
  visible.value = true;
}
// The dialog stays open until you close it, so a request can run first.
function confirmed(): void {
  status.value = "Confirmed locally";
  visible.value = false;
}
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Button variant="primary" @click="review(false)">Review publish</J3Button>
      <J3Button variant="danger" @click="review(true)">Delete workspace</J3Button>
    </J3Cluster>
    <J3ConfirmDialog v-model:open="visible" v-bind="ask" :danger="deleting" cancel="Cancel" @confirm="confirmed" @cancel="status = 'Cancelled'" />
    <J3Text kind="small" v-bind="live" :text="status" />
  </J3Stack>
</template>
```

## Usage

Put the safe action first. The parent owns completion and closes the model once the action succeeds.

### Do and don't

- Do: Name the action and explain its consequence.
- Don't: Avoid a vague confirmation such as OK.

### On phones

The decision stays compact and the action footer remains reachable.

### Anatomy

1. **Question** names the decision.
2. **Cancel** leaves the current state intact.
3. **Confirm** describes the action that follows.

## States

- Standard confirm
- Danger filled confirm
- Async busy confirm

## Keyboard

Built on J3Dialog: while closed, the dialog adds no tab stop; open it from your own trigger via v-model:open (the exposed open() and close() methods request a parent-owned update:open change). Opening moves focus to the safe action, the first button in the footer, unless an input in the default slot comes before it. Tab and Shift+Tab move between the safe action, the confirm button and Close (and a scrolling body) without leaving the dialog; Enter or Space presses the focused button. The safe action emits cancel and then update:open(false). Escape, a backdrop press and Close only emit update:open(false); persistent ignores Escape and backdrop presses. The confirm button only emits confirm: the parent runs the action, sets loading while it runs, and closes the model once it succeeds. While loading, focus stays where it is, and no key or press cancels, closes or confirms again. Closing returns focus to the element that was focused before opening.

## Accessibility

J3Dialog's native modal dialog (role dialog, aria-modal true) named by title, which defaults to "Confirm", with J3Dialog's frame, title line, scrolling body, widths and phone layout over color.v5.backdrop (D-055). message is plain body text; the default slot replaces it. The footer holds two J3Buttons in reading order: the safe action (secondary, "Cancel" by default), then the confirm button (primary, "Confirm" by default). Name the confirm button after its action, such as "Delete draft". danger makes the confirm button a filled danger button: heading text on the v5 danger-fill (6.92:1) in a v5 danger-fill-border frame, with the v5 danger-fill-hover fill (5.57:1) and a bright border under the pointer, unchanged while busy (D-083); the wording, not the colour, must say that the action is destructive. loading sets aria-busy on the content and on the confirm button, whose label keeps its name and width behind the 12 px arc, marks the safe action aria-disabled: it looks disabled and does nothing, but stays focusable, with its focus ring at full strength, and announces "Working" politely from inside the modal. Report a failed action in the default slot and clear loading, so that both choices work again. Under forced colours the browser draws the frame, buttons and labels in system colours, the busy arc uses ButtonText and focus rings use Highlight. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (when open): J3Button's ring.
- The body scroll area viewport, when the content scrolls (tabindex 0): J3ScrollArea's ring.
- The safe action (when open): J3Button's ring.
- The danger confirm button (when open): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `confirm` | `string` | No | — | Label for the confirmation action. |
| `cancel` | `string` | No | — | Text for the cancellation action. |
| `danger` | `boolean` | No | `false` | Use the destructive action treatment. |
| `loading` | `boolean` | No | `false` | Set it while the confirmed action runs. The person cannot close, cancel or confirm the dialog again; open and close() still work. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. Cancel and Close still work. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `confirm` | — | Fires when the user requests confirm. |
| `cancel` | — | Fires when the user requests cancel. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the dialog through v-model:open. |
| `close` | — | `void` | Ask the parent to close the dialog through v-model:open. It works while loading too. |

## Tokens

- `--color-v5-bright`
- `--color-v5-danger-fill`
- `--color-v5-danger-fill-border`
- `--color-v5-danger-fill-hover`
- `--color-v5-heading`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
