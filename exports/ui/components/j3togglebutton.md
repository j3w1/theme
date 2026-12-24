# @j3w1/ui 5.0.0-alpha.0 — J3ToggleButton

Theme 5.0.0-alpha.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3togglebutton/)

Latch a two-state action such as checking an order.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3ToggleButton } from "@j3w1/ui";

// The parent sets saving while it persists the selection.
defineProps<{ saving?: boolean }>();
const emit = defineEmits<{ save: [value: boolean] }>();
const checked = ref(false);
</script>

<template>
  <!-- One root keeps the empty status line from taking space. -->
  <div>
    <J3ToggleButton v-model="checked" label="Check" :loading="saving" @update:model-value="emit('save', $event)" />
    <span role="status" aria-live="polite">{{ saving ? "Saving selection" : "" }}</span>
  </div>
</template>
```

## Usage

Keep the label stable. The aria-pressed value changes each time the action is toggled.

### Do and don't

- Do: Keep the same word in both states.
- Don't: Avoid a second check mark inside the selected button.

### On phones

Tap once to toggle. The selected fill remains visible after release.

### Anatomy

1. **Label** names a persistent option.
2. **Pressed state** stays visible after the pointer leaves.

## States

- The component has one state; the examples above show it.

## Keyboard

Tab focuses the toggle. Enter toggles on press and Space on release. Disabled toggles are skipped. Loading keeps focus and blocks activation. Keyboard focus draws a 1 px solid ring 1 px outside the toggle or 3 px inside a group. A mouse press leaves no ring.

## Accessibility

Bind v-model to a boolean. The native button exposes aria-pressed and emits update:modelValue before click. Keep the name stable. The default slot replaces label. Give an icon-only toggle an aria-label. J3Button supplies the icon, size, loading arc and levels. The default secondary toggle is 24 px tall with 8 px sides and an 11.5 px label. Off uses a rose label on black with a line frame and the selected fill on hover and mouse press. On uses a bold heading label and a select fill and frame that darken on press. Disabled content stays at 38% under the pointer. Loading sets aria-busy and aria-disabled. Announce the busy action in a polite status region mounted outside the button before loading starts. Under forced colours a pressed toggle uses Highlight and HighlightText when enabled and GrayText and Canvas when disabled. If a slotted child changes its own text, the reserved bold width follows it. Selection follows the provider and defaults to off.

## Focus ring

- The standalone toggle: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `icon` | `string` | No | — | Registered icon name. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | — | Choose a visual treatment. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-primary`
- `--color-v5-primary-hover`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-size-hair`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
