# @j3w1/ui 5.0.0-alpha.0 — J3Range

Theme 5.0.0-alpha.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3range/)

Choose an approximate value with one handle.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Range } from "@j3w1/ui";

const volume = ref(40);
const threshold = ref(65);
</script>

<template>
  <!-- Alone, J3Range draws its own label beside the track and updates its readout while dragging. -->
  <J3Range v-model="volume" label="Preview volume" :min="0" :max="100" :step="5" />
  <!-- Inside a J3Field, the field's label and hint name and describe the slider handle. -->
  <J3Field label="Alert threshold" hint="Use arrows for 5 %, Page Up/Down for 50 %.">
    <J3Range v-model="threshold" :min="0" :max="100" :step="5" unit="%" />
  </J3Field>
</template>
```

## Usage

Use the arrows to adjust one step, Page Up or Down for ten and Home or End for a limit. For typed precision use J3NumberField.

### Do and don't

- Do: Always display the current numeric value beside the track.
- Don't: Don’t use a slider when exact typing is faster — use J3NumberField.

### On phones

Drag horizontally to adjust the value. A vertical gesture scrolls the page.

### Anatomy

1. **Track** shows the available interval.
2. **Handle** moves to the point you press and follows the arrow keys.

## States

- Default
- Focus
- Disabled (38%)

## Keyboard

Tab reaches the slider handle unless disabled; a read-only slider keeps its tab stop and ignores edits. ArrowRight and ArrowUp increase by one step, ArrowLeft and ArrowDown decrease by one step, Shift with any arrow or PageUp and PageDown move ten steps, and Home and End jump directly to min and max. Pressing Escape during a pointer drag cancels the drag and restores the raw bound value from before it.

## Accessibility

A native button with role slider exposing aria-valuemin, aria-valuemax, aria-valuenow and aria-valuetext (formatted with en-US grouping, a true minus sign and the optional unit). Bind v-model to a number (when replacing a native <input type="range">, sync the value through v-model because the button does not participate in native form submission). Give it a label, aria-label or aria-labelledby, or place it alone in a J3Field so the field's label names it through its for and id, its help or error line describes it, and its invalid, required and disabled states reach the handle; without a name, development builds warn. Because WAI-ARIA 1.2 does not support aria-required on role slider, required (from the prop or an enclosing J3Field) exposes a visually hidden "Required" description through aria-describedby instead. Its own error shows under the row in v5 danger with a hidden × glyph, role alert, aria-invalid and aria-describedby. Inside a disabled J3Fieldset or native disabled fieldset it is disabled. The look follows v1.38's final cascade (field.range): a 24 px inline-flex row with 8 px gaps, v5 text label at 12 / 18 px mono, a 148 px track (shrinking to 64 px) with 6 px side margins, a 6 px black rail framed in 1 px v5 control red (3 px radius), a 4 px v5 control fill, a 14 px round v5 bright handle framed in 1 px v5 active red, and a tabular-nums v5 heading readout; on narrow viewports (400 px and below) or inside a J3Field the row and readout wrap to prevent horizontal overflow. Keyboard focus draws a 1 px solid v5 focus ring 1 px outside the handle and clears its border, never after a mouse press. Disabled dims the whole row once to 38 % with a not-allowed cursor, v5 accent fill and v5 heading handle border, unchanged under the pointer. The track and handle allow vertical page scrolling and pinch-zoom on touchscreens (touch-action pan-y pinch-zoom). Forced colours draw the rail, fill, handle, focus ring and disabled state in system colours. Selection follows the provider and defaults to on for content while the track stays non-selectable.

## Focus ring

- The slider handle (whose border clears while the ring shows): 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `min` | `number` | No | `0` | Lower bound of the control. |
| `max` | `number` | No | `100` | Upper bound of the control. |
| `step` | `number` | No | `1` | Increment between allowed values. |
| `unit` | `string` | No | — | Unit printed beside the value. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-text`
- `--v5-motion-quick`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-icon-size`
- `--v5-size-space-10`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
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
