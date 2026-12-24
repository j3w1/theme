# @j3w1/ui 5.0.0-alpha.0 — J3TimePicker

Theme 5.0.0-alpha.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3timepicker/)

Choose a 24-hour time, duration, or quiet-hours range with day chips.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3TimePicker } from "@j3w1/ui";

const startTime = ref("09:30");
const breakDuration = ref("1 h");
const quietStart = ref("22:00");
const quietEnd = ref("07:00");
const quietDays = ref([1, 2, 3, 4, 5]);
</script>

<template>
  <J3Stack :gap="16">
    <J3TimePicker v-model="startTime" label="Start time" :minute-step="30" />
    <J3TimePicker v-model="breakDuration" mode="duration" label="Break reminder" />
    <J3TimePicker
      v-model:start="quietStart"
      v-model:end="quietEnd"
      v-model:days="quietDays"
      mode="range"
      label="Quiet hours"
    />
  </J3Stack>
</template>
```

## Usage

The popup opens scrolled to the selected value with type-to-filter and a right-aligned check mark. Ranges crossing midnight add a next day caption.

### Do and don't

- Do: Show the selected time when the list opens.
- Don't: Avoid mixing 12-hour and 24-hour labels in one list.

### On phones

The time list opens in a sheet at the selected time. Type to filter.

### Anatomy

1. **Trigger** displays the selected time.
2. **List** opens at the current selection. Type to narrow the choices.

## States

- Default (~128 px)
- Invalid
- Disabled (38%)

## Keyboard

Tab reaches the time trigger button (and in range mode, the seven circular day chips before the Start and End triggers). Enter or Space on the trigger opens the attached popover and moves focus into the filter input; type to jump (for example "10p", "22" or "14:30"), ArrowDown and ArrowUp move the highlighted option, Enter selects it and returns focus to the trigger (or cancels without submitting a form when no option matches), and Escape closes without changing the value and returns focus to the trigger. Inside the listbox, one roving option holds tabindex 0 and ArrowDown, ArrowUp, Home and End move focus between options. In range mode, Enter or Space toggles each day chip independently. Disabled controls are skipped; readonly controls keep their tab stops (with aria-disabled on readonly day chips) and ignore edits.

## Accessibility

Renders a 24 px trigger button (at least 104 px wide) showing the formatted value in tabular figures with an 8 x 5 px rose chevron that rotates 180 degrees in v5 active red while open, attached to a 176 px J3Popover with a type-to-filter jump input over a 1 px v5 data-rule divider (D-073) and a 216 px scrollable J3ScrollArea listbox with soft top and bottom fade edges. The list opens scrolled to the selected option, which fills with v5 selected and a right-aligned check with no reserved left slot. mode="time" (default) generates sorted 24-hour (or 12-hour when use24h is false) slots by minuteStep (default 30, clamped 1..60 with non-finite or < 1 values falling back to 30) and inserts an off-step effective value in sorted order. mode="duration" reuses the same filterable popup for preset or custom duration options. mode="range" renders seven 32 px circular multi-select day chips named in full (Sunday through Saturday) resting on v5 toggle-rest (D-074) with v5 line border (hover v5 frame-hover and v5 heading), selected on v5 primary with v5 heading (pointer hover/press on D-062 v5 on-hover and v5 on-press), followed by "from" [Start] "to" [End] pickers and a "next day" caption whenever end is earlier than or equal to start. Integrates with J3Field (dropping duplicate visible labels and wiring id, description, invalid, required and disabled state without duplicating the outer field id onto nested range triggers) and disabled J3Fieldset. error sets aria-invalid and draws a role alert × line below (with × hidden from assistive technology). disabled fades to 38 % opacity with not-allowed cursor and no hover lift; readonly sets aria-readonly on triggers and aria-disabled on day chips at full strength. Keyboard focus clears the trigger border (even while hovered) and draws the 1 px solid v5 focus ring 2 px outside the trigger and day chips, and 1 px inside the filter input and options, never after a mouse press. Selection follows the provider and defaults to on for content.

## Focus ring

- The time trigger button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `mode` | `"time" \| "duration" \| "range"` | No | `"time"` | Select the interaction or display mode. |
| `use24h` | `boolean` | No | `true` | Show times on the 24-hour clock. Set it to false for AM and PM. |
| `minuteStep` | `number` | No | `30` | Interval between times in minutes. |
| `options` | `readonly (string \| { value?: string; label?: string })[]` | No | — | Selectable choices in display order. |
| `start` | `string` | No | `"22:00"` | Parent value for start. |
| `end` | `string` | No | `"07:00"` | Parent value for end. |
| `days` | `readonly number[]` | No | — | Chosen weekdays in range mode, from 0 for Sunday to 6 for Saturday. |
| `showDays` | `boolean` | No | `true` | Include weekday controls. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:start` | `value: string` | Write the new value to start. |
| `update:end` | `value: string` | Write the new value to end. |
| `update:days` | `value: number[]` | Write the new value to days. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-data-rule`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-frame-hover`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-primary`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-toggle-rest`
- `--density-control-height`
- `--density-control-padding-x`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-control-padding`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-key-radius`
- `--v5-size-option-height`
- `--v5-size-space-10`
- `--v5-size-space-4`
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
