# @j3w1/ui 5.0.0-alpha.0 — J3Tooltip

Theme 5.0.0-alpha.0 · Overlays > Floating

[Documentation](https://j3w1.github.io/theme/components/j3tooltip/)

Provide an extra hint for a control whose name already makes sense.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Tooltip } from "@j3w1/ui";

const copied = ref(false);
function copy() {
  copied.value = true;
  setTimeout(() => (copied.value = false), 1500);
}
</script>

<template>
  <p>
    <J3Tooltip text="Reload keeps the current layout" shortcut="R">
      <J3Button>Reload</J3Button>
    </J3Tooltip>
    <J3Tooltip :text="copied ? 'Copied' : 'Copy the SHA-256 digest'" :open="copied">
      <J3Button @click="copy">Copy digest</J3Button>
    </J3Tooltip>
  </p>
</template>
```

## Usage

Hover briefly or focus the child to reveal the hint. Escape dismisses it. Use a popover for interactive content.

### Do and don't

- Do: Keep tooltips to 1–4 words and pair icon-only buttons with shortcut hints.
- Don't: Don’t put links, buttons, or critical error messages inside a tooltip.

### On phones

Tap or focus the trigger to read the hint without hovering.

### Anatomy

1. **Trigger** exposes the hint on hover or focus.
2. **Hint** stays within the visible area.

## States

- Visible (#0d0707)
- With shortcut

## Keyboard

The tooltip adds no tab stop. Focusing the trigger shows it at once, and leaving or blurring the trigger hides it unless open holds it. While it is shown, Escape hides it wherever focus is, so a tip shown by hover can be dismissed too; that Escape is spent on the tip, so a popover or dialog under it stays open until the next one. Escape during the 500 ms hover delay cancels it without being spent. A tip that open holds shows again after Escape when its text changes.

## Accessibility

Use the tooltip for an extra hint on a control whose name already makes sense, never as its only name, and never for buttons, links or other content people must reach; use a popover for that. While shown, the trigger (the first button, link, input or tabindex element in the slot, else the wrapper) is described by the tooltip through aria-describedby, which is removed again when it hides. Hover shows it after 500 ms; a mouse that leaves before then never shows it. On a touch screen a tap shows it, any press outside the trigger hides it unless open holds it, and the gap grows so the hint clears a 44 px touch target. It sits 8 px above the trigger, or below when it does not fit, centred on the trigger and kept 8 px inside the visible viewport; it hides when the trigger leaves the screen or neither side fits, and follows the trigger on scroll, resize and zoom. It is a black surface in a 1 px v5 control-red frame with v5 heading text at 12 / 16 px, 4 / 8 px padding, no arrow, no shadow and at most 320 px wide less the viewport margins. shortcut adds the key after the text as a J3Kbd. open holds it shown, so a control can change its one hint in place (for example "Copied"). It rises 4 px as it fades in over v5.motion-fast; under reduced motion it just appears. It opens in the top layer, so no clipping ancestor cuts it off, and it never takes the pointer, so the pointer cannot move onto it: keep the hint short enough to read without that. Its text is set at weight 400, upright, with no letter spacing or case change, whatever its trigger's text uses. When one page mounts several Vue apps, give each its own app.config.idPrefix so tooltip ids stay unique. Selection follows the provider.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `shortcut` | `string` | No | — | Key that triggers the control. It shows as a key cap after the text. |
| `open` | `boolean` | No | `false` | Keep the tooltip shown, for example to change its text to Copied. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | The control that the tooltip describes. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-heading`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3HoverCard](https://j3w1.github.io/theme/components/j3hovercard/)
