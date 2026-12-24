# @j3w1/ui 5.0.0-alpha.0 — J3Popover

Theme 5.0.0-alpha.0 · Overlays > Floating

[Documentation](https://j3w1.github.io/theme/components/j3popover/)

Reveal short contextual details beside a trigger.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Popover } from "@j3w1/ui";

const open = ref(false);
</script>

<template>
  <div>
    <J3Popover label="Shipment">
      <template #default="{ close }">
        <p>Carton 4 of 6 shipped on 12 March.</p>
        <J3Button @click="close">Done</J3Button>
      </template>
    </J3Popover>
    <J3Popover label="Downloads" icon="download">
      <p>Invoice 4471 and its packing list are ready.</p>
    </J3Popover>
    <J3Popover v-model:open="open" label="Filters">
      <template #trigger="{ toggle, open: shown }">
        <J3Button variant="tertiary" :aria-expanded="shown" @click="toggle">Filters</J3Button>
      </template>
      <p>Show only unpaid invoices.</p>
    </J3Popover>
  </div>
</template>
```

## Usage

Keep actions inside the panel. Escape dismisses it and restores focus. Use a dialog for a blocking decision.

### Do and don't

- Do: Use J3Popover for compact secondary forms, filters, and pickers anchored to a button.
- Don't: Don’t nest popovers inside popovers or use a popover for destructive confirmations (use J3Dialog).

### On phones

The content opens from the bottom and scrolls inside the sheet.

### Anatomy

1. **Trigger** opens a compact panel.
2. **Panel** moves to fit the available space.
3. **Escape returns** focus to the trigger.

## States

- Closed trigger
- Open trigger

## Keyboard

The default trigger is a button: Tab to it and press Enter or Space to open or close the panel. Opening moves focus to the first input, menu item or option in the panel, else its first button or link, else the panel itself. Tab moves through the panel natively. Escape closes the top open popover and returns focus to its trigger, as the close function the default slot receives does; a press outside the panel and the whole trigger closes it and leaves focus where the press put it, so a toggle that is not the trigger's first control still closes what it opened.

## Accessibility

The default trigger is a J3Button showing the label and a chevron, with aria-expanded and aria-controls naming the panel; a trigger slot receives toggle and open and must set aria-expanded on its own control. The default trigger needs a label to have an accessible name; development builds warn when it has none. A trigger slot with no button, link, input or tabindex element anchors the panel to its first element. The panel has role group and is named by the label; its content scrolls inside a J3ScrollArea named by the label, else "Details". It opens in the top layer, so no clipping ancestor cuts it off. It is a black v5 canvas surface in one 1 px v5 control-red frame on all four sides, with v5 text, 8 px padding, square corners and no shadow, at least the trigger's width and at most 320 px less 6 px viewport margins. A trigger with a visible top border joins the panel: the panel overlaps its border by 1 px and the trigger takes the v5 control border while open; a frameless trigger opens 2 px clear. The panel aligns to the trigger's left edge, shifts to stay inside the visible viewport, opens below or flips above when below is too short and above has more room, and is never taller than the room on its side. It follows the trigger on scroll, resize, zoom and size changes and, while anchored, closes when the trigger leaves the screen or when the browser reports it wholly hidden by a scrolling or clipping ancestor, including a scroller inside an open shadow root, which it follows too; as a sheet it stays open when the page scrolls or an on-screen keyboard shrinks the viewport. Popovers nest: Escape and a press outside close only the top one. On a coarse pointer it is a bottom sheet over the v5 backdrop dim; a tap on the dim only closes the sheet and returns focus to its trigger: nothing on the page underneath gets the press, focus or click, however long the press is held, nor does a press that starts while the sheet fades out, even one held until the sheet has gone, or the second tap of a double tap, while presses on the sheet's own frame and padding stay in the sheet and a nested sheet's dim closes only that sheet. Known limit (#190): a mouse or pen double-click that lands within one frame of a finger lifting off a just-closed sheet loses its dblclick; it needs two pointers within one frame. Only a tap closes it: a drag, a cancelled touch or a long press that ends without a click leaves the sheet open, and a drag may scroll the page. An input in it is not focused on opening, so the on-screen keyboard does not cover it. Anchored, it rises 2 px as it fades in over v5.motion-fast and fades out with a 4 px move over v5.motion-regular; as a sheet it fades without moving; under reduced motion, or in a provider with motion reduce, it appears and goes at once. open (v-model:open) controls it; left unset, the popover keeps its own state. disabled disables the default trigger and closes the popover, emitting update:open false; an uncontrolled popover stays closed when re-enabled, while a bound open that its parent leaves true opens it again. A popover kept alive by KeepAlive closes when its page is hidden. The chevron is v5 rose at rest and when disabled, v5 bright on hover and v5 active while open, and under reduced motion it turns without a transition. count renders a J3Badge inside the default trigger beside the label, formatting finite numbers in the provider locale. icon draws a 16 px J3Icon before the label in the default trigger, through J3Button's icon, and the chevron is left out, as v1.38. Selection follows the provider.

## Focus ring

- The default trigger: J3Button's ring.
- The panel, focused when it has no control of its own (tabindex -1): no ring, as a programmatic focus target.
- The panel's scroll area viewport, when its content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `icon` | `string` | No | — | Registered icon name. |
| `count` | `string \| number` | No | — | Number of associated items. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `scope: { toggle: () => void; open: boolean }` | Provide custom trigger content. |
| `default` | `scope: { close: () => void }` | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-active`
- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-option-inset`
- `--v5-size-panel-padding`
- `--v5-type-font-ui`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
