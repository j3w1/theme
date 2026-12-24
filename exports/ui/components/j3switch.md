# @j3w1/ui 5.0.0-alpha.0 — J3Switch

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3switch/)

Apply a binary setting as soon as it changes.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Switch } from "@j3w1/ui";

// Settings that persist at once: the switch is busy until the save answers, and ignores presses meanwhile.
const strict = ref(true);
const verbose = ref(false);
const saving = ref(false);
async function save(value: boolean): Promise<void> {
  saving.value = true;
  await new Promise(done => setTimeout(done, 600));
  verbose.value = value;
  saving.value = false;
}
</script>

<template>
  <J3Cluster>
    <J3Switch v-model="strict" label="Strict dark-only check" />
    <J3Switch :model-value="verbose" :loading="saving" label="Verbose token log" @update:model-value="save" />
    <J3Switch :model-value="true" disabled label="Locked" />
  </J3Cluster>
</template>
```

## Usage

Keep the name stable and let the checked state communicate whether the setting is on. Space toggles it.

### Styling hooks

Density hooks for a parent short of room, each with its default when unset: `--j3-switch-min-width` (0) and `--j3-switch-justify-content` (start) size and centre the switch. `--j3-switch-label-position` (static), `--j3-switch-label-clip-path` (none), `--j3-switch-label-width` (auto), `--j3-switch-label-height` (auto) and `--j3-switch-label-overflow` (visible) hide the label from sight when set together to absolute, inset(50%), 0, 1px and hidden; it still names the switch. J3AppBar sets them at its dense step.

### Do and don't

- Do: Use J3Switch for settings that apply immediately without clicking Save.
- Don't: Don’t put switches inside forms that wait for a Submit button (use J3Checkbox instead).

### On phones

Keep the label next to the switch on the same row.

### Anatomy

1. **Track** holds the moving handle.
2. **Position** indicates the setting even without colour.

## States

- On
- Off
- Disabled (38%)
- Busy

## Keyboard

The switch is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of its value, except while busy; bound with v-model the parent's value decides, and unbound the switch keeps its own state, as defineModel does. A disabled switch is skipped.

## Accessibility

A button with role switch: aria-checked is true or false and it is named by its label; there is no On or Off word, the switch alone shows its state. loading (v1.38's name, as on J3Button and J3TextField) sets aria-busy and ignores presses until the parent clears it. While it lasts, the status an app's controls share says Saving, followed by the label prop when there is one; with two switches busy it says the last one, and a hidden switch says nothing. The busy word is in a polite status message. Checked in the browser's accessibility tree, not with a screen reader. Every attribute goes to the switch button. Inside a J3Field the switch takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 2 px side padding; a 30 x 16 px pill in a 1 px v5 control frame with 2 px padding, the v5 canvas with a 10 px v5 text thumb when off, v5 primary with a v5 bright thumb moved 14 px when on, both over v5.motion-regular; the label 8 px after it in v5 text at 11.5 / 18 px. Busy keeps the state and turns the thumb into a ring, v5 busy-ring with a v5 heading top, that turns every v5.motion.busy-turn and stands still under the system reduced-motion setting or a provider's motion reduce. Disabled fades the row to v5.state.disabled-opacity with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 2 px outside the row, never after a mouse press. Under forced colours the track and the thumb draw in system colours: off a CanvasText thumb at the start of a Canvas track in a CanvasText frame, on a HighlightText thumb at the end of a Highlight track; disabled draws in GrayText at full strength, and busy rings the thumb in its own colour. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The switch row: the track and its label: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |

## Tokens

- `--color-v5-bright`
- `--color-v5-busy-ring`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-primary`
- `--color-v5-text`
- `--j3-switch-justify-content`
- `--j3-switch-label-clip-path`
- `--j3-switch-label-height`
- `--j3-switch-label-overflow`
- `--j3-switch-label-position`
- `--j3-switch-label-width`
- `--j3-switch-min-width`
- `--v5-motion-busy-turn`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-motion-regular`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-2`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
