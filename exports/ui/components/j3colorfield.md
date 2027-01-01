# @j3w1/ui 5.8.0 — J3ColorField

Theme 5.8.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3colorfield/)

Choose a swatch, type a hex colour or use the colour picker.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3ColorField } from "@j3w1/ui";

const selection = ref<string | undefined>("#ffa2a7");
</script>

<template>
  <J3ColorField v-model="selection" label="Series colour" />
</template>
```

## Usage

Invalid text stays in the field while the model keeps the last valid colour. Each swatch has a keyboard name.

### Do and don't

- Do: Offer curated j3w1 theme swatches alongside direct hex entry.
- Don't: Don’t render a native browser colour input or light-mode OS colour wheel.

### On phones

Open the picker sheet and drag within the colour plane, or tap a swatch.

### Anatomy

1. **Swatch** shows the current colour.
2. **Value** accepts a hexadecimal colour with optional opacity.
3. **Check mark** identifies the selected tile.

## States

- Default
- Invalid hex
- Disabled (38%)

## Keyboard

Tab moves from the hex input to the open-picker button and then to the swatch radiogroup's one tab stop (the selected swatch, else the first). Typing edits the hex draft; valid #rrggbb or #rrggbbaa values update the model immediately while invalid text stays in the input and IME composition waits until compositionend before validating. In the swatch radiogroup, Arrow keys wrap through swatches and Home and End jump to the first and last, moving focus and updating the colour. Enter or Space on the open-picker button opens the colour picker popover and focuses the Saturation and Value plane (Arrow keys move 1 % and Shift+Arrow 10 %; pointer drag supports Escape to restore the pre-drag colour without closing); Tab then moves to the Hue (0–359) and Opacity (0–100 %) sliders and the synced Hex input; Escape closes the popover and returns focus to the open-picker button. Disabled controls are skipped; readonly keeps the hex input focusable while disabling swatches and the picker.

## Accessibility

Composes J3TextField, J3Popover, J3Button, J3Range, J3Tooltip and J3Icon without rendering a native browser colour input. Inside a J3Field the hex input (or the swatch radiogroup in swatchesOnly mode) takes the field's id, label, description, invalid, required and disabled state while nested popover controls are isolated from the enclosing field context so IDs and labels never duplicate in DOM or SSR; an enclosing disabled J3Fieldset disables all controls. Each 24 px solid swatch is a radio button inside a named radiogroup with a keyboard name (from names, built-in theme names, or "Colour" plus the hex) and matching J3Tooltip, a 1 px v5 line ring on dark swatches (relative luminance below 0.1), a high-contrast 16 px check icon and 2 px v5 heading outer ring when selected, and a 1 px v5 focus ring 3 px inside on keyboard focus. The 24 px hex box pairs a 16 px preview chip with a 24 × 22 px picker button (-1 px keyboard focus ring) that opens a 272 px top-layer popover (bottom sheet on coarse pointers) with a 120 px SV plane, Hue and Opacity sliders, and a Hex input; opacity keeps the alpha byte (#rrggbbaa) even at 100 %. Invalid hex drafts show a role alert × message while the model and preview keep the last valid colour. Disabled fades to 38 % with not-allowed cursors and no hover lift. Forced colours preserve exact swatch and preview fills with Highlight focus rings. Selection follows the provider and defaults to on for content.

## Focus ring

- The hex input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The open-picker button: 1 px solid v5 focus red, 1 px inside its edge.
- The saturation and value plane (while open): 1 px solid v5 focus red, 1 px inside its edge.
- The swatches group's one tab stop: the selected swatch, else the first: 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `colors` | `readonly string[]` | No | — | Ordered colour choices. |
| `opacity` | `boolean` | No | `false` | Keep the alpha byte even at 100%. The picker accepts six or eight hex digits. |
| `swatchesOnly` | `boolean` | No | `false` | Show only the named radio tiles for a fixed palette. |
| `names` | `Readonly<Record<string, string>>` | No | — | Map hex values to accessible colour names. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| undefined` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-optical-white`
- `--color-v5-text`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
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
