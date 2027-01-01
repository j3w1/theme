# @j3w1/ui 5.6.0 — J3DateRangePicker

Theme 5.6.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3daterangepicker/)

Choose a start and end date from a shared calendar or type both dates within permitted limits.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3DateRangePicker, J3Stack, type J3DateRangeValue } from "@j3w1/ui";

const period = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-16" });
</script>

<template>
  <J3Stack>
    <J3DateRangePicker v-model="period" label="Reporting period" />
  </J3Stack>
</template>
```

## Usage

The model uses { start, end } in YYYY-MM-DD; a form submits two named values. First pick sets start, hover or focus previews the span, second pick sets end and closes. Escape or clicking away keeps the previous complete range.

### Do and don't

- Do: Use J3DateRangePicker or J3DatePicker with range for start-to-end spans.
- Do: Configure or remove quick picks through the presets prop.
- Don't: Commit a half-selected range when the calendar closes.
- Don't: Rely on colour alone to show the selected span.

### On phones

Switches to one month with wrapping quick picks inside a bottom sheet so the calendar stays inside 412 px and narrow Fold viewports.

### Anatomy

1. **Range field** holds start and end inputs, clear × and the calendar trigger in one frame.
2. **Quick picks** offer common spans beside the calendar and disable invalid presets.
3. **Calendar** shows two months side by side on wide screens, one month on phones, with month and year jump controls and a word summary.

## States

- a range chosen
- empty
- choosing
- invalid
- disabled

## Keyboard

Tab reaches the start date input, the end date input, the clear × button (when a range is chosen), and the calendar trigger button. Typing edits the raw start and end drafts without committing on every keystroke; Enter or leaving the field validates ISO YYYY-MM-DD or short/full month names, chronological order, inclusive min/max bounds, disabled dates, and optional maxSpan, committing complete valid ranges or an empty range (half ranges are never committed; IME composition is ignored). ArrowDown on either input or Enter/Space on the trigger opens the Monday-first calendar dialog. Inside the calendar, Tab moves through quick picks, year and month jump controls, the single roving tabindex 0 enabled day cell, and Clear; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, PageUp, PageDown, Shift+PageUp and Shift+PageDown navigate days, months and years while previewing the span on focus; Enter or Space sets the start date on the first pick (picking before start restarts; picking the same day twice selects a one-day range) and commits the end date and closes on the second pick; Escape closes an open month/year jump view or closes the popover without committing any half range and returns focus to the trigger. Clearing via × commits an empty range immediately and focuses the start input.

## Accessibility

Renders a 300 px framed field (at least 34 px tall, black v5 canvas, 1 px v5 edge border turning v5 active on hover, focus, open or invalid) with named start and end date inputs (short-date display when blurred, raw ISO or draft while focused or invalid, SSR-safe across years and timezones), two hidden ISO form inputs (startName/endName or <name>-start/<name>-end, omitted while disabled), a clear × button, and a 32 x 32 px calendar trigger with an 8 x 5 px rose chevron (aria-expanded, aria-haspopup dialog, aria-controls). The J3Popover dialog shows quick picks beside two side-by-side months on wide viewports and a stacked single month on narrow phones (412 px) and touch sheets, inline month and year jump controls, and non-colour-only range cues: primary-filled bold start and end days with active frames and outer edge bars, a continuous select-filled band with top and bottom hairline rails between them, dashed preview rails while choosing, a word summary showing both dates and inclusive day count, and a polite live region announcing start selection, committed range and span, clearing, and limit explanations. Inside a J3Field, inherits field id, labelId, description, invalid, required and disabled state while dropping its own label. Selection follows the provider and defaults to on for content.

## Focus ring

- The start date input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The end date input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The clear ×, while a range is chosen: 1 px solid v5 focus red, 1 px inside its edge.
- The calendar trigger button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3DateRangeValue` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `startPlaceholder` | `string` | No | — | — |
| `endPlaceholder` | `string` | No | — | — |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDates` | `readonly string[] \| ((iso: string) => boolean)` | No | — | ISO date list or predicate returning true for unavailable days. |
| `maxSpan` | `number` | No | — | Maximum inclusive span length in days. |
| `presets` | `readonly J3DateRangePreset[] \| false` | No | — | Quick picks beside the calendar. Defaults to Today, Last 7 days, Last 30 days, This month and Last month; pass false or [] to hide. |
| `startName` | `string` | No | — | Form field name for the submitted ISO start date (defaults to <name>-start when name is set). |
| `endName` | `string` | No | — | Form field name for the submitted ISO end date (defaults to <name>-end when name is set). |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3DateRangeValue` | Write the new value to modelValue. |
| `validity` | `valid: boolean` | Emits the validation result. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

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
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-primary`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-text`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3DatePicker](https://j3w1.github.io/theme/components/j3datepicker/)
- [J3MonthPicker](https://j3w1.github.io/theme/components/j3monthpicker/)
- [J3TimePicker](https://j3w1.github.io/theme/components/j3timepicker/)
- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Field](https://j3w1.github.io/theme/components/j3field/)
- [J3Fieldset](https://j3w1.github.io/theme/components/j3fieldset/)
