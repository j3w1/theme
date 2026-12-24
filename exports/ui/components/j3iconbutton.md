# @j3w1/ui 5.0.0-alpha.0 — J3IconButton

Theme 5.0.0-alpha.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3iconbutton/)

Put a frequent action in a tight toolbar when the symbol is familiar.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3IconButton, J3Tooltip } from "@j3w1/ui";

// A toolbar of icon actions: each needs a label, which names it for assistive technology. The pin is a toggle
// through aria-pressed; the parent sets saving while the save runs.
defineProps<{ saving?: boolean }>();
const emit = defineEmits<{ refresh: []; copy: []; close: []; save: [] }>();
const pinned = ref(false);
</script>

<template>
  <J3Cluster :gap="8">
    <J3IconButton label="Refresh" icon="reset" @click="emit('refresh')" />
    <J3IconButton label="Copy link" icon="copy" variant="secondary" @click="emit('copy')" />
    <J3Tooltip text="Pin panel" shortcut="P">
      <J3IconButton label="Pin panel" icon="pin" :aria-pressed="pinned" @click="pinned = !pinned" />
    </J3Tooltip>
    <J3IconButton label="Save" icon="save" :loading="saving" @click="emit('save')" />
    <J3IconButton label="Close" icon="close" @click="emit('close')" />
    <J3IconButton label="Add" icon="plus" disabled />
  </J3Cluster>
</template>
```

## Usage

Give every icon an action name. Space and Enter activate the button. A busy icon keeps its original width.

### Do and don't

- Do: Always provide a concise accessible name and tooltip.
- Don't: Never use a busy ellipsis inside an icon button.

### On phones

Space between icons leaves room to tap adjacent actions.

### Anatomy

1. **Glyph** identifies the action.
2. **Label** supplies the accessible name even when the icon is the only visible content.

## States

- Default
- Hover (#0d0707 lift)
- Focus
- Pressed
- Busy (12 px arc)
- Disabled (38%)

## Keyboard

Tab to the button. Enter activates it on press and Space on release. A disabled button is skipped. A busy (loading) button keeps its tab stop and its focus, but Enter, Space and clicks do nothing. The ring is J3Button's and shows on keyboard focus only, never after a mouse press: 1 px solid v5 focus red 2 px outside (1 px outside a primary one).

## Accessibility

A native button with no visible text, named by label (its aria-label): name the action, as "Refresh" or "Close". label is required, and development builds warn when it is blank and no aria-labelledby names the button. It is a J3Button with an icon and no default slot, so its look is J3Button's, measured on v1.38's j3iconbutton page in Chromium: an 18 px icon in a 32 px square with no fill or frame on the default tertiary level (v1.38's ghost), a v5 text label colour and the icon in the v5 icon colour; secondary adds the black fill and the 1 px v5 line frame, danger the v5 active frame and danger colour, primary is 36 px with a 20 px icon. Under a hovering pointer and while pressed it lifts to the v5 hover fill (#0d0707). Beside other controls it takes J3Button's row look: the icon in the v5 text colour, heading on hover, keyboard focus and when pressed or toggled. aria-pressed (passed through to the button) makes a toggle: pressed, it keeps the v5 hover lift with a heading icon, and a standalone tertiary one under the pointer shows its rose label again, as v1.38. disabled uses the native disabled state and aria-disabled: 38 % opacity, a 1 px v5 disabled border, no fill, unchanged under the pointer. loading sets aria-busy and aria-disabled, hides the icon in place and turns J3Button's 12 px arc. No tooltip of its own (v1.38 has none): wrap it in a J3Tooltip to show its name. Selection follows the provider.

## Focus ring

- The button, a J3Button with no label: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | Yes | — | Visible or accessible name of the control. |
| `icon` | `string` | No | — | Registered icon name. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"tertiary"` | Choose a visual treatment. |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` | Use submit or reset inside a form. The default is button. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `icon` | — | Draw your own symbol. It replaces the icon prop. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-text`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
