# @j3w1/ui 5.7.0 — J3DatePicker

Theme 5.7.0 · Forms > Date and time

[Documentation](https://j3w1.github.io/theme/components/j3datepicker/)

Choose or type a single date, date with time, or date range in one compact 24 px field.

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

A date range is always ONE J3DatePicker with range, never two separate date fields. Single mode binds a YYYY-MM-DD string (v-model) and optional HH:MM time (v-model:time); range mode binds { start, end } in YYYY-MM-DD (empty strings when cleared) and supports min, max, disabledDates (ISO array or predicate), maxSpan (inclusive day limit), and optional presets (hidden unless passed). In a form, single mode submits one hidden ISO input (name); range mode submits two (startName/endName, defaulting to <name>-start and <name>-end). Typing validates on Enter or blur and emits update:modelValue and validity without committing invalid or half-chosen values. In range mode, first click sets Start (keeping the calendar open), hover or focus previews the band, and second click sets End and applies on desktop (clicking before Start restarts; Escape or closing halfway keeps the previous value).

### Do and don't

- Do: Keep the field compact (24 px high, sized to its date content); let the calendar open at its width.
- Do: Use ONE J3DatePicker with range for start-to-end spans, passing presets only when quick picks help.
- Don't: Stretch the field or the calendar across the column.
- Don't: Build a date range from two separate J3DatePicker fields (no From/Through pair).

### On phones

Opens as a bottom sheet. In range mode, months stack vertically to scroll above a pinned summary and primary Confirm button, keeping the grid and actions inside the viewport.

### Anatomy

1. **Date field** keeps the clear × and trigger inside one compact 24 px frame.
2. **Calendar** marks the chosen day (or Start/End endpoints and tinted range band) and disables unavailable dates.
3. **Time** can be set separately in single-date mode.

## States

- a date chosen
- empty
- focus-visible
- calendar open
- invalid
- disabled

## Keyboard

A date range is always ONE J3DatePicker with range, never two separate date fields. Tab reaches the date input, the clear × button (when a date or range is chosen), the calendar trigger button, and any companion J3TimePicker trigger (single mode). Typing edits the raw draft without committing on every keystroke; Enter or blur parses ISO YYYY-MM-DD or short/full month names (or start – end in range mode), validates real calendar dates, inclusive min/max bounds, disabledDates and maxSpan, and commits valid values or empty state while emitting update:modelValue and validity (ignored during IME composition). ArrowDown on the input or Enter/Space on the trigger opens the Monday-first calendar dialog and focuses the chosen day or today (never the Previous month button). Inside the calendar, Tab moves between navigation/jump controls, the single roving tabindex 0 enabled day cell, and footer actions (All, Today on desktop, or Confirm on touch/narrow sheets); ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, PageUp, PageDown (and Shift+PageUp/PageDown in range mode) navigate days, months and years while previewing the range on focus. Enter or Space selects a day and closes in single mode; in range mode the first pick sets Start (keeping the popover open; picking before Start restarts; picking the same day twice selects a 1-day range), and the second pick commits and closes on desktop or stages the range for Confirm in a touch/narrow sheet. Escape closes an open month/year jump view or closes the popover without changing the committed value and returns focus to the trigger. Clearing via × commits empty immediately and focuses the input. Disabled controls are skipped; readonly keeps the input focusable while disabling the trigger and ignoring edits.

## Accessibility

A date range is always ONE J3DatePicker with range (modelValue { start, end } in YYYY-MM-DD), never two date fields. Composes a compact 24 px tall content-width J3TextField (placeholder defaulting to "All") with short-date display when blurred ("Dec 12" or "Dec 10 – Dec 14" in the current year, with full years before mount for deterministic SSR) and raw ISO or draft text while focused or invalid, hidden ISO form input(s) (name in single mode; startName/endName or <name>-start/<name>-end in range mode, omitted while disabled), a 22 x 22 px (24 x 24 px on coarse pointers) calendar trigger button with aria-expanded, aria-haspopup dialog and aria-controls linked to the open named nonmodal Calendar dialog containing an 8 x 5 px rose chevron (v5 bright on hover, v5 active rotated 180 degrees while open), and a compact J3Popover calendar panel aligned to the field box on v5 canvas with a 1 px v5 line frame. Supports single date, with min/max limits, companion v-model:time (single mode), range, disabledDates (ISO array or predicate), maxSpan (inclusive days), and optional presets (shown only when explicitly passed). In range mode, desktop shows one compact month with inline month/year jump, non-colour-only Start/End endpoint cells (primary fill, active frame, outer edge bar, Start/End tag, heading-white focus ring) and tinted select band with hairline rails, dashed preview band, short summary ("Dec 10 – Dec 14 · 5 days"), quiet All/Today actions, and a polite live region; touch/narrow viewports switch to a bottom sheet with stacked scrollable months, summary, All, and a primary Confirm button. Inside a J3Field, inherits field id, labelId, description, invalid, required and disabled state while dropping its duplicate label and isolating any companion J3TimePicker. Selection follows the provider and defaults to on for content.

## Focus ring

- The date input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The clear ×, while a date is chosen: 1 px solid v5 focus red, 1 px inside its edge.
- The calendar trigger button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| J3DateRangeValue` | No | — | Parent value for modelValue. |
| `range` | `boolean` | No | `false` | Enables single-field date range selection with a { start, end } model. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDates` | `readonly string[] \| ((iso: string) => boolean)` | No | — | ISO date list or predicate returning true for unavailable days when range is set. |
| `maxSpan` | `number` | No | — | Maximum inclusive span length in days when range is set. |
| `presets` | `readonly J3DateRangePreset[] \| false` | No | — | Optional quick picks shown when range is set and a non-empty list is passed; hidden when omitted, empty, or false. |
| `startName` | `string` | No | — | Form field name for the submitted ISO start date when range is set (defaults to <name>-start when name is set). |
| `endName` | `string` | No | — | Form field name for the submitted ISO end date when range is set (defaults to <name>-end when name is set). |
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
- `--color-v5-danger`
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
- `--density-control-height`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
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
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3MonthPicker](https://j3w1.github.io/theme/components/j3monthpicker/)
- [J3TimePicker](https://j3w1.github.io/theme/components/j3timepicker/)
- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
