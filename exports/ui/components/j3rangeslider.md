# @j3w1/ui 5.0.0-alpha.0 — J3RangeSlider

Theme 5.0.0-alpha.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3rangeslider/)

Set both ends of an interval without letting the handles cross.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3RangeSlider } from "@j3w1/ui";

const replyDelay = ref<[number, number]>([20, 45]);
const windowRange = ref<[number, number]>([30, 70]);
</script>

<template>
  <!-- Alone, J3RangeSlider draws its own label and two handles that may meet but never cross. -->
  <J3RangeSlider v-model="replyDelay" label="Reply delay" :min="0" :max="100" :step="5" unit="s" />
  <!-- Inside a J3Field, the field's label names both handles as "<label> minimum" and "<label> maximum". -->
  <J3Field label="Working window" hint="Each handle stops at the other handle's value.">
    <J3RangeSlider v-model="windowRange" :min="0" :max="100" :step="5" unit="s" />
  </J3Field>
</template>
```

## Usage

Each handle is a separate keyboard stop. Clicking the track moves the nearer handle. Home and End respect the other bound.

### Do and don't

- Do: Use J3RangeSlider for numeric intervals; use two J3DatePicker inputs for date ranges.
- Don't: Don’t allow the lower thumb to cross above the upper thumb or omit a numeric readout.

### On phones

Press near the handle you want, then drag without crossing the other value.

### Anatomy

1. **Handles** set the lower and upper limits without crossing.
2. **Fill** shows the selected interval.

## States

- Disabled

## Keyboard

Tab reaches the lower handle and then the upper handle; disabled handles are skipped and read-only handles keep their tab stops while blocking edits. ArrowRight and ArrowUp increase by one step, ArrowLeft and ArrowDown decrease by one step, Shift with any arrow or PageUp and PageDown move ten steps, and Home and End jump directly to each handle's exact reachable limit (min or high for the lower handle, low or max for the upper handle) without crossing the other handle. Pressing Escape during a pointer drag cancels the drag and restores the raw bound interval from before it.

## Accessibility

Two native buttons with role slider exposing dynamic aria-valuemin and aria-valuemax so handles may meet at the same value without crossing, along with aria-valuenow and aria-valuetext (formatted with en-US grouping, a true minus sign and the optional unit). Bind v-model to a [low, high] number tuple (sync the interval through v-model because the buttons do not participate in native form submission). Each handle is named "<label> minimum" and "<label> maximum", either from label/aria-label or via aria-labelledby inside a J3Field whose label focuses the lower handle on click; without a name, development builds warn. Because WAI-ARIA 1.2 does not support aria-required on role slider, required (from the prop or an enclosing J3Field) exposes a visually hidden "Required" description through aria-describedby on both handles instead. The last moved handle stacks on top, while a focused handle rises above its sibling until blur without overwriting the last-moved order. Pressing the track moves the nearer handle and updates the "low–high" readout live while dragging. Its own error shows under the row in v5 danger with a hidden × glyph, role alert, aria-invalid and aria-describedby; inside a disabled J3Field, J3Fieldset or native disabled fieldset both handles are disabled. The look follows v1.38's final cascade (field.range): a 24 px inline-flex row with 8 px gaps, v5 text label at 12 / 18 px mono, a 148 px track (shrinking to 64 px) with 6 px side margins, a 6 px black rail framed in 1 px v5 control red (3 px radius), a 4 px v5 control fill spanning from low to high, two 14 px round v5 bright handles framed in 1 px v5 active red, and a tabular-nums v5 heading readout; on narrow viewports (400 px and below) or inside a J3Field the row and readout wrap to prevent horizontal overflow. Keyboard focus draws a 1 px solid v5 focus ring 1 px outside the focused handle and clears its border, never after a mouse press. Disabled dims the whole row once to 38 % with a not-allowed cursor, v5 accent fill and v5 heading handle borders, unchanged under the pointer. The track and handles allow vertical page scrolling and pinch-zoom on touchscreens (touch-action pan-y pinch-zoom). Forced colours draw the rail, fill, handles, focus ring and disabled state in system colours. Selection follows the provider and defaults to on for content while the track stays non-selectable.

## Focus ring

- The lower handle (whose border clears while the ring shows): 1 px solid v5 focus red, 1 px outside its edge.
- The upper handle (whose border clears while the ring shows): 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `readonly [number, number]` | No | — | Parent value for modelValue. |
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
| `update:modelValue` | `value: [number, number]` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | `thumb?: "min" \| "max"` | `void` | Focus the underlying control. |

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
