# @j3w1/ui 5.6.0 — J3DatePicker

Theme 5.6.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3datepicker/)

Choose a day or type a date within a permitted window; set range to select a start and end date.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, J3Stack } from "@j3w1/ui";

const releaseDate = ref("2026-12-12");
</script>

<template>
  <J3Stack>
    <J3DatePicker v-model="releaseDate" label="Release date" />
  </J3Stack>
</template>
```

## Usage

The model uses YYYY-MM-DD (or { start, end } with range). Check on blur or Enter. Arrow keys move between days in the displayed month.

### Do and don't

- Do: Keep the field compact; let the calendar open at its width.
- Don't: Stretch the field or the calendar across the column.

### On phones

Use the sheet calendar. The month controls and date grid stay inside the viewport.

### Anatomy

1. **Date field** keeps the trigger inside the frame.
2. **Calendar** marks the chosen day and disables dates outside the range.
3. **Time** can be set separately.

## States

- a date chosen
- empty
- focus-visible
- calendar open
- invalid
- disabled

## Keyboard

Tab reaches the date input, the clear × button (when a date is chosen), the calendar trigger button, and any companion J3TimePicker trigger. Typing edits the raw draft without committing on every keystroke; Enter or blur parses ISO YYYY-MM-DD or short/full month names, validates real calendar dates and inclusive min/max bounds, and commits valid dates or empty string (ignored during IME composition). ArrowDown on the input or Enter/Space on the trigger opens the Monday-first calendar dialog on the current date or closest selectable month. Inside the calendar, Tab moves between Previous month (‹), Next month (›), the single roving tabindex 0 enabled day cell, All and Today; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, PageUp and PageDown navigate days and selectable months (clamping at min/max without dropping focus); Enter or Space selects a day and closes the popover; Escape closes without changing the date and returns focus to the trigger. Clearing via × commits empty string immediately and focuses the input. Disabled controls are skipped; readonly keeps the input focusable while disabling the trigger and ignoring edits. With range set, delegates keyboard behaviour to J3DateRangePicker.

## Accessibility

Composes a 230 px J3TextField (at least 34 px box height, placeholder defaulting to "All") with short-date display when blurred ("Dec 12" in the current year, "Dec 12 2025" in other years) and raw ISO or draft text while focused or invalid, a hidden ISO form input when name is provided so FormData always submits the committed YYYY-MM-DD value (omitted while disabled), a 32 x 32 px calendar trigger button named "Choose date" with aria-expanded, aria-haspopup dialog and aria-controls linked to the open named nonmodal Calendar dialog containing an 8 x 5 px rose chevron (v5 bright on hover, v5 active rotated 180 degrees while open), a J3Popover calendar panel on v5 canvas with a 1 px v5 line frame (borderless on the joined edge on desktop, preserving sheet safe-area padding and centred at 224 px on touch), a polite live-region month-and-year heading, a Monday-first 7-column grid of 32 x 24 px day buttons named by ISO YYYY-MM-DD with aria-pressed and disabled state outside min/max, footer All (tertiary) and Today buttons, and an optional companion J3TimePicker when time is supplied. With range set, delegates to J3DateRangePicker with a { start, end } model while leaving single-date picking unchanged. Inside a J3Field, the date input inherits field id, labelId, description, invalid, required and disabled state while dropping its duplicate label, and the companion J3TimePicker is isolated from the enclosing J3Field so ids and labels never duplicate in DOM or SSR. Invalid input sets internal error "Enter a valid date within range." (overridden by an external error prop), emits validity false without emitting an invalid model value, and announces the error in a role alert × line. Keyboard focus turns the input box frame v5 active red on input focus or while open, and draws the 1 px solid v5 focus ring 1 px inside the clear ×, calendar trigger and day cells, never after a mouse press. Selection follows the provider and defaults to on for content.

## Focus ring

- The date input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The clear ×, while a date is chosen: 1 px solid v5 focus red, 1 px inside its edge.
- The calendar trigger button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| J3DateRangeValue` | No | — | Parent value for modelValue. |
| `range` | `boolean` | No | `false` | Enables range selection using J3DateRangePicker with a { start, end } model. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `startPlaceholder` | `string` | No | — | — |
| `endPlaceholder` | `string` | No | — | — |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDates` | `readonly string[] \| ((iso: string) => boolean)` | No | — | — |
| `maxSpan` | `number` | No | — | — |
| `presets` | `readonly J3DateRangePreset[] \| false` | No | — | — |
| `startName` | `string` | No | — | — |
| `endName` | `string` | No | — | — |
| `time` | `string` | No | — | Optional v-model:time in HH:mm opens a companion J3TimePicker. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| J3DateRangeValue` | Write the new value to modelValue. |
| `update:time` | `value: string` | Write the new value to time. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-text`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3DateRangePicker](https://j3w1.github.io/theme/components/j3daterangepicker/)
- [J3TimePicker](https://j3w1.github.io/theme/components/j3timepicker/)
- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
