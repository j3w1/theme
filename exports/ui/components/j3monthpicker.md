# @j3w1/ui 5.8.1 — J3MonthPicker

Theme 5.8.1 · Forms > Date and time

[Documentation](https://j3w1.github.io/theme/components/j3monthpicker/)

Pick one, many or a span of months.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3MonthPicker, J3Stack } from "@j3w1/ui";

const months = ref<string[]>(["2026-11", "2026-12"]);
</script>

<template>
  <J3Stack>
    <J3MonthPicker v-model="months" label="Billing months" />
  </J3Stack>
</template>
```

## Usage

Choose one month, several months or a month span. Click toggles a month; Shift-click or Shift with arrows selects a range from the anchor.

### Do and don't

- Do: Use J3MonthPicker when users filter or report by whole months rather than exact days.
- Do: Disable months with no data via disabledMonths or min and max.
- Don't: Imitate multi-month selection with a segmented control.
- Don't: Rely on colour alone to show chosen months or spans.

### On phones

Opens inside a bottom sheet with wrapping quick picks and the 3x4 month grid centred inside 412 px and 768 px viewports.

### Anatomy

1. **Trigger field** shows a concise summary (such as Nov, Dec 2026 or Oct–Dec 2026), exposes the full spoken list to assistive technology, and holds the clear × and chevron.
2. **Quick picks** offer This month, Last 3 months, This quarter and This year above the grid.
3. **Month grid** displays 12 months of one year in 3 columns with previous/next year arrows, an inline 12-year jump, and centred month labels that stay unmoved when selected.

## States

- several chosen
- empty
- a span
- invalid
- disabled

## Keyboard

Tab reaches the month picker trigger button and the clear × button (when months are chosen). Enter, Space or ArrowDown on the trigger opens the month grid dialog and moves focus to the roving month cell. Inside the dialog, Tab moves through quick picks, Previous year, the inline year jump button, Next year, the single roving tabindex 0 enabled month cell, Clear and Done; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, PageUp and PageDown navigate months and years (crossing year boundaries and clamping at min/max without dropping focus); Space or Enter toggles a month in multiple mode, selects and closes in single mode, or starts and commits a valid span in span mode. In multiple mode, Shift-click and Shift+arrows select an enabled-only interval grown or reversed from a stable anchor while preserving unrelated picks. Escape closes an open year jump grid first, or closes the popover, discards any unfinished span draft, and returns focus to the trigger. Clearing via × empties the selection immediately and focuses the trigger.

## Accessibility

Renders a compact 240 px framed field (at least 24 px tall, black v5 canvas, 1 px v5 edge border turning v5 active on hover, focus, open or invalid) with a trigger button showing a concise summary (such as "Nov, Dec 2026", "Oct–Dec 2026" or "5 months") and an 8 x 5 px rose chevron, a visually hidden full spoken summary wired via aria-describedby, a clear × button, and hidden form inputs (repeated name in multiple mode, single name in single mode, startName/endName or <name>-start/<name>-end in span mode, omitted while disabled). The J3Popover dialog switches to a bottom sheet on touch/narrow viewports and shows wrapping quick picks, year navigation with an inline 12-year jump grid, a 3-column 12-month grid with centred unmoved labels (bold heading text, primary fills and active borders on chosen months with no check marks, Highlight and HighlightText under forced colours), span bands and dashed previews, a summary footer, and a polite live region. Pre-mount markup is deterministic across years and timezones, with current-month highlighting and quick picks refreshed after mount. Inside a J3Field, inherits field id, labelId, description, invalid, required and disabled state while dropping its own label. Model values are sorted YYYY-MM strings in multiple mode (default), a YYYY-MM string in single mode, or { start, end } in span mode. Selection follows the provider and defaults to on for content.

## Focus ring

- The month picker trigger button: 1 px solid v5 focus red, 1 px inside its edge.
- The clear ×, while months are chosen: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3MonthPickerValue` | No | — | Parent value for modelValue. |
| `mode` | `"multiple" \| "single" \| "span"` | No | `"multiple"` | Selection mode: multiple (default, sorted YYYY-MM array), single (YYYY-MM string), or span ({ start, end }). |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledMonths` | `readonly string[] \| ((month: string) => boolean)` | No | — | YYYY-MM list or predicate returning true for unavailable months. |
| `presets` | `readonly J3MonthPreset[] \| false` | No | — | Quick picks above the month grid. Defaults to This month, Last 3 months, This quarter and This year (or This month in single mode); pass false or [] to hide. |
| `startName` | `string` | No | — | Form field name for the submitted start month in span mode (defaults to <name>-start when name is set). |
| `endName` | `string` | No | — | Form field name for the submitted end month in span mode (defaults to <name>-end when name is set). |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3MonthPickerValue` | Write the new value to modelValue. |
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
- `--color-v5-select`
- `--color-v5-text`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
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
- [J3FilterBar](https://j3w1.github.io/theme/components/j3filterbar/)
- [J3Field](https://j3w1.github.io/theme/components/j3field/)
- [J3Fieldset](https://j3w1.github.io/theme/components/j3fieldset/)
