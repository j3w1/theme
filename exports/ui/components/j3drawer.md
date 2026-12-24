# @j3w1/ui 5.0.0-alpha.0 — J3Drawer

Theme 5.0.0-alpha.0 · Overlays > Dialogs

[Documentation](https://j3w1.github.io/theme/components/j3drawer/)

Inspect one record without leaving the list.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Drawer, J3Stack } from "@j3w1/ui";

const visible = ref(false);
const showFinished = ref(false);
const showIdle = ref(false);
const message = ref("");

function reset(): void {
  showFinished.value = false;
  showIdle.value = false;
}
function apply(): void {
  visible.value = false;
  message.value = "Filters applied";
}
</script>

<template>
  <J3Stack>
    <J3Button style="justify-self: start" @click="visible = true">Open filters</J3Button>
    <J3Drawer v-model:open="visible" title="Filters">
      <J3Checkbox v-model="showFinished" label="Show finished" />
      <J3Checkbox v-model="showIdle" label="Show idle" />
      <template #footer>
        <J3Button variant="tertiary" @click="reset">Reset</J3Button>
        <J3Button variant="primary" @click="apply">Apply</J3Button>
      </template>
    </J3Drawer>
    <small role="status">{{ message }}</small>
  </J3Stack>
</template>
```

## Usage

The panel opens from the end on desktop and from the bottom on a phone. Escape restores the opener.

### Do and don't

- Do: Use J3Drawer for inspectors, detail panes, and mobile navigation menus.
- Don't: Don’t use a drawer for quick yes/no confirmations (use J3Dialog).

### On phones

Swipe the header to dismiss or tap Close. The content scrolls independently.

### Anatomy

1. **Title** and close action stay at the top.
2. **Body** scrolls independently.
3. **Footer keeps** actions within reach.

## States

- Right side (320 px)
- Left side (320 px)

## Keyboard

Built on J3Dialog: while closed, the drawer adds no tab stop; open it via v-model:open (the exposed open() and close() methods request a parent-owned update:open change). Opening shows a modal dialog in the top layer, locks background scroll without layout shift, traps Tab and Shift+Tab across all sequential tab stops inside the drawer, and returns focus to the opener on close. The focus trap includes tab stops inside open shadow roots; a closed shadow root cannot be read, so its stops are not counted. Escape gives any topmost open popup first refusal, cancels an active header swipe without closing, and otherwise closes the drawer unless persistent or busy; backdrop presses, header swipes past the threshold, the Close button, slot close callbacks, and native <form method="dialog"> submissions obey the same busy guard. KeepAlive deactivation releases the scroll lock and reactivation resumes while open stays true.

## Accessibility

A full-height modal side panel built on J3Dialog (role dialog, aria-modal true, named by its title, defaulting to "Details", with aria-busy="true" on the drawer content and a sibling polite status announcement inside the modal boundary outside the busy subtree when busy=true) on v5 canvas over color.v5.backdrop (D-055). side="right" (default) uses a 1 px v5 control frame, docks to the right edge at 320 px (480 px for md or lg) and full viewport height on desktop, and becomes a bottom sheet (full width, anchored above the visual viewport bottom, auto height up to 85 dvh) on narrow phones (600 px and below) with swipe-down dismissal on the header. side="left" uses a 1 px v5 line frame (v1.38 html:2194) and stays a full-height side panel on the left edge at every viewport (capped at 100 vw minus 48 px on narrow phones, used for mobile navigation drawers). Reuses J3Dialog's wrapping 40 px min-height header, one-device-pixel title line, tertiary icon-only J3Button Close action, footer button tones, J3ScrollArea body, and optional header-actions and footer slots with the scroll-aware footer divider. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (when open): J3Button's ring.
- The body scroll area viewport, when the content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `side` | `"right" \| "left"` | No | `"right"` | Edge the panel opens from. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the drawer open on Escape, on a press outside it and on a swipe. The Close button still works. |
| `busy` | `boolean` | No | `false` | Set it while an action runs. The person cannot close the drawer until it ends; open and close() still work. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `header-actions` | `scope: { close: () => void }` | Add actions to the header, before the Close button. |
| `footer` | `scope: { close: () => void }` | Content below the main body. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the drawer through v-model:open. |
| `close` | — | `void` | Ask the parent to close the drawer through v-model:open. It works while busy too. |

## Tokens

- `--color-v5-backdrop`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-line`
- `--v5-motion-motion`
- `--v5-motion-motion-ease`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
