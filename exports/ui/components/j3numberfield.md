# @j3w1/ui 5.0.0-alpha.0 — J3NumberField

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3numberfield/)

Choose a number field for an exact count with useful limits. Keep invalid input visible so the reader can correct it.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3NumberField } from "@j3w1/ui";

const workspaces = ref(10);
const lowest = ref(1);
const highest = ref(20);
const share = ref(50);
</script>

<template>
  <!-- The minus button fades at the minimum and the plus button at the maximum. -->
  <J3Cluster :gap="16" align="start">
    <J3NumberField v-model="workspaces" label="Workspaces (1–20)" :min="1" :max="20" />
    <J3NumberField v-model="lowest" label="At minimum (1)" :min="1" :max="20" />
    <J3NumberField v-model="highest" label="At maximum (20)" :min="1" :max="20" />
    <J3NumberField v-model="share" label="Step 5 · Shift ×10 (0–100)" :min="0" :max="100" :step="5" />
  </J3Cluster>
</template>
```

## Usage

Set inclusive min, max, and step bounds so the input width reflects the expected range. Keep invalid drafts visible so the reader can correct them.

### Do and don't

- Do: Size the field to the expected digit count and bound min/max explicitly.
- Don't: Don’t stretch a two-digit number field across a full 600 px column.

### On phones

The numeric keyboard supports direct entry alongside the two step controls.

### Anatomy

1. **Stepper** buttons decrease and increase the value. Each fades at its limit.
2. **Input** uses `type="text"`, `inputmode="numeric"` and `role="spinbutton"`.

## States

- Default
- At min (− faded)
- Disabled (38%)

## Keyboard

Tab reaches the input; the − and + buttons sit outside the tab order, and a disabled field is skipped. Up and Down Arrow move one step, with Shift ten; Page Up and Page Down move ten steps; Home goes to min and End to the highest step within max. Steps start at min and may be fractional. If a JavaScript number cannot represent the exact last step, End and Increase reach the highest step it can represent. On a range where it can represent almost none of the steps, End can leave the value unchanged. From an off-grid model, the first step reaches the next grid point in the requested direction. Only values on the grid within the bounds emit update:modelValue. While the editable field has focus, each vertical wheel event takes one step up or down and prevents scrolling. Horizontal scrolling, including sideways motion with slight vertical drift and Shift+wheel, passes through. Ctrl+wheel, pinch and the wheel without focus also pass through. Typing edits a local draft with comma grouping. An invalid draft blocks native form submission and keeps its text. With a name, a native form gets the plain number (1234, -5) from one hidden input, and after a form reset the field shows its model again, or its first value when nothing is bound. Enter or leaving the field shows the range message. Read-only takes focus and blocks edits and stepping.

## Accessibility

The text input uses inputmode numeric (decimal for a fractional min or step) and role spinbutton, with aria-valuemin, aria-valuemax and aria-valuenow, and aria-valuetext set to the draft while it is not a valid value. Inside a J3Field the field's label names it through its for and the id the field gives (useId, so server and client renders match), the field's help or error line describes it, and the field's invalid, required and disabled reach it; the number field then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. The buttons are named Decrease and Increase with the input's label, aria-label or aria-labelledby references, and are disabled at their limit and while the field is read-only or disabled. A draft out of range or off a step shows "Enter min to max" (with "in steps of" when step differs from 1) under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby, with aria-invalid; error shows its own message the same way. When draft validity changes, the input updates its native validity before emitting the validity event. Holding a button repeats after 400 ms every 80 ms. The look is v1.38's final computed cascade measured in Chromium (field.look, field.number): a grid as wide as its parts with 4 px between the label and the box, the label in v5 muted at 12 / 18 px; one 24 px row, a 1 px v5 edge frame on the v5 canvas holding a 24 x 22 px − cell, the value and a 24 x 22 px + cell with no divider; the value centred in v5 heading at 11.5 px in tabular figures, as wide as the longest allowed value plus 8 px either side; the 18 px glyphs in v5 text, the v5 hover fill under the pointer and the v5 select fill while pressed. At a limit a button fades to v5.state.disabled-opacity with its glyph at 80 %. Hover and any focus inside the box, keyboard or pointer, turn the frame v5 active and draw no outline; a mouse press on a button focuses it without a ring. Invalid keeps the frame v5 active. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. Prefix and suffix sit outside the numeric value, 8 px either side. Reversed bounds show a configuration error, disable stepping and omit spinbutton range semantics. In forced colours the focused input frame uses Highlight. Selection follows the provider and defaults to on for content; the value stays selectable.

## Focus ring

- The input (the − and + buttons sit outside the tab order): no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | — | The number. Left unset, the field shows the minimum. Only a number in range and on a step is emitted. |
| `label` | `string` | No | — | Names the input and the increase and decrease buttons. |
| `min` | `number` | Yes | — | Set inclusive bounds. The last reachable step can fall below max. |
| `max` | `number` | Yes | — | Set inclusive bounds. The last reachable step can fall below max. |
| `step` | `number` | No | `1` | Increment between allowed values, counted from min. It must be above 0. |
| `readonly` | `boolean` | No | `false` | Allow copying and focus. Block edits and both buttons. |
| `disabled` | `boolean` | No | `false` | Skip the whole control in the tab order. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Controls the label. Input values stay selectable. |

| Slot | Props | Description |
| --- | --- | --- |
| `prefix` | — | Keep units outside the numeric value. |
| `suffix` | — | Keep units outside the numeric value. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |
| `increment` | — | `void` | Move one step within bounds. |
| `decrement` | — | `void` | Move one step within bounds. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
- [Forms](https://j3w1.github.io/theme/forms/)
