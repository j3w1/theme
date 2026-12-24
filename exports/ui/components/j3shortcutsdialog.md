# @j3w1/ui 5.0.0-alpha.0 — J3ShortcutsDialog

Theme 5.0.0-alpha.0 · Overlays > Dialogs

[Documentation](https://j3w1.github.io/theme/components/j3shortcutsdialog/)

List keyboard bindings in a single discoverable surface.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Kbd, J3ShortcutsDialog, type J3Shortcut } from "@j3w1/ui";

const visible = ref(false);

const shortcuts: J3Shortcut[] = [
  { label: "Keyboard shortcuts", keys: ["?"] },
  { label: "Open command palette", keys: ["Ctrl", "K"] },
  { label: "Find in editor", keys: ["Ctrl", "F"] },
  { label: "Save active panel", keys: ["Ctrl", "S"] },
  { label: "Dismiss overlay", keys: ["Esc"] },
];
</script>

<template>
  <J3Button @click="visible = true"><J3Kbd>?</J3Kbd> Keyboard shortcuts</J3Button>
  <J3ShortcutsDialog v-model:open="visible" :items="shortcuts" />
</template>
```

## Usage

Use a separate keycap per physical key. Keep keyboard shortcuts available from visible controls too.

### Do and don't

- Do: Register bindings through useHotkeys() so the shortcuts dialog never goes stale.
- Don't: Don’t trigger single-key shortcuts while the user is typing in a field.

### On phones

Rows scroll inside the dialog. Each physical key keeps its own label.

### Anatomy

1. **Groups** organise related actions.
2. **Keycaps** separate individual keys in each shortcut.

## States

- Grouped rows
- Filtered match

## Keyboard

A J3Dialog: closed, it adds no tab stop. Open it from a visible control through v-model:open; it registers no key of its own, so an app that opens it with ? listens for that key and ignores it while the reader types in a field. Opening moves focus to the Close button; Tab and Shift+Tab stay inside, between Close and, when the rows scroll, the row list, which arrow keys, Page Up, Page Down, Home and End scroll. Escape, a press on the backdrop and Close dismiss it (persistent leaves only Close) and focus returns to the control that opened it.

## Accessibility

Lists keyboard shortcuts in a modal J3Dialog named by its title, Keyboard shortcuts unless one is given. Each item is one row, at least 24 px tall and 2 px from the next, in 12 / 18 px v5 text that follows the reader's text size: the label at the start, then its keys at the row's end, one J3Kbd per physical key, 4 px apart and at least 16 px from the label. A long label wraps, and keys that would take more than 60 % of the row wrap under each other at the row's end, so nothing is cut on a phone or at 200 % text; many rows scroll inside the dialog. Like v1.38 it draws neither group headings nor a filter field: pass the items to show, and say in the title when they are filtered. The rows only describe shortcuts, they run nothing: keep every action reachable from a visible control too. Selection follows the provider and defaults to on for the labels; the key caps are chrome and stay off.

## Focus ring

- The close button (when open): J3Button's ring.
- The body scroll area viewport, when the rows scroll (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3Shortcut[]` | No | — | Ordered entries to display. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the dialog open on Escape and on a press outside it. The Close button still works. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-leading-ui`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
