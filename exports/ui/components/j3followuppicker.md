# @j3w1/ui 5.6.0 — J3FollowUpPicker

Theme 5.6.0 · Forms > Pickers and ranges

[Documentation](https://j3w1.github.io/theme/components/j3followuppicker/)

Quick follow-up or exact date and time.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3FollowUpPicker, J3Stack, type J3FollowUpValue } from "@j3w1/ui";

const followUp = ref<J3FollowUpValue | null>({ date: "2026-01-02", time: "09:00" });
</script>

<template>
  <J3Stack>
    <J3FollowUpPicker
      v-model="followUp"
      label="Follow up with supplier"
      :now="{ date: '2026-01-01', time: '10:30' }"
    />
  </J3Stack>
</template>
```

## Usage

Model a local date (YYYY-MM-DD) with an optional 24-hour time (HH:mm). Pass now or timeZone when working in another time zone or under a fixed test clock.

### Do and don't

- Do: Show each quick choice with the exact day and time it resolves to.
- Don't: Mark an overdue follow-up by colour alone.

### On phones

Quick choices and the calendar open in a bottom sheet. Rows and values wrap cleanly at 412 px and doubled text.

### Anatomy

1. **Trigger** reads the chosen follow-up in plain words, marks overdue values with a badge, and clears with ×.
2. **Quick choices** list Later today, Tomorrow, This weekend and Next week with exact target timestamps.
3. **Pick date and time** switches the same panel to the Monday-first calendar and time picker.

## States

- chosen
- empty
- overdue
- quick choices open
- exact date and time
- invalid
- disabled

## Keyboard

Tab reaches the follow-up trigger button and the inline clear × button when a follow-up is chosen. Enter or Space opens the J3Popover panel on the quick choices list. Inside the quick choices listbox, ArrowDown, ArrowUp, Home and End move between enabled choices and Enter or Space picks one and closes the panel. Activating "Pick date and time" (or "Pick date" in dateOnly mode) switches the same panel to the Monday-first calendar and J3TimePicker; Arrow keys, Home, End, PageUp and PageDown navigate days, Tab reaches Back, month buttons, the time picker and Set, and Escape closes the popover and returns focus to the trigger. Disabled controls are skipped; readonly keeps the trigger focusable while blocking opening and clearing.

## Accessibility

Displays the chosen follow-up in plain words (such as "Tomorrow 09:00, Fri 2 Jan") or the placeholder when empty. Overdue values show an explicit "Overdue" badge with a warning icon alongside the active border and expose "Overdue" in the trigger's accessible name, never relying on colour alone. Quick choices show each choice's exact day and time, hide or disable past choices via pastChoices, and enforce min, max and disabledDays. Inside a J3Field, the trigger inherits field id, labelId, description, invalid, required and disabled state while isolating the nested J3TimePicker so ids and labels never duplicate. Hidden form inputs submit the named value (and optional dateName/timeName) when not disabled. Before mount without a deterministic now or timeZone, server rendering formats the full date with year so SSR and hydration match in any year and zone. Selection follows the provider and defaults to on for content.

## Focus ring

- The follow-up trigger button: 1 px solid v5 focus red, 1 px inside its edge.
- The clear ×, while a follow-up is chosen: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `J3FollowUpValue \| null` | No | — | Chosen follow-up { date, time? } or null when empty. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | `"Set follow-up"` | Hint shown while the input is empty. |
| `variant` | `"field" \| "button"` | No | `"field"` | Trigger presentation: field (default) or compact button. |
| `dateOnly` | `boolean` | No | `false` | Omits time selection and stores only local YYYY-MM-DD dates. |
| `now` | `Date \| string \| J3FollowUpClock` | No | — | Reference current local time (Date, ISO string or { date, time }) for quick choices, relative wording and overdue detection. |
| `timeZone` | `string` | No | — | Optional IANA time zone (such as Asia/Shanghai) for interpreting Date or instant now values. |
| `choices` | `readonly J3FollowUpChoice[]` | No | — | Custom quick choices overriding Later today, Tomorrow, This weekend and Next week. |
| `defaultTimes` | `Partial<J3FollowUpDefaultTimes>` | No | — | Overrides default HH:mm times for the built-in quick choices. |
| `defaultTime` | `string` | No | `"09:00"` | Initial HH:mm time when picking an exact date without a prior time. |
| `workingDays` | `readonly number[]` | No | — | Working weekday numbers (0 = Sunday .. 6 = Saturday); defaults to Monday through Friday. |
| `pastChoices` | `"hide" \| "disable"` | No | `"hide"` | Hide or disable quick choices that are already in the past. |
| `min` | `string` | No | — | Lower bound of the control. |
| `max` | `string` | No | — | Upper bound of the control. |
| `disabledDays` | `readonly (string \| number)[] \| ((isoDate: string) => boolean)` | No | — | Disabled ISO dates, weekday numbers (0 = Sunday .. 6 = Saturday) or predicate function. |
| `use24h` | `boolean` | No | `true` | Use 24-hour clock labels when true (default) or 12-hour AM/PM when false. |
| `minuteStep` | `number` | No | `30` | Minute interval for the exact time list (default 30). |
| `dateName` | `string` | No | — | Optional hidden form input name for the chosen ISO YYYY-MM-DD date. |
| `timeName` | `string` | No | — | Optional hidden form input name for the chosen HH:mm time. |
| `open` | `boolean` | No | — | Controlled open state of the follow-up popover. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3FollowUpValue \| null` | Write the new value to modelValue. |
| `update:open` | `open: boolean` | Write the new value to open. |
| `change` | `value: J3FollowUpValue \| null` | Emitted when the user picks or clears a follow-up value. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |
| `clear` | — | `void` | Clears the chosen follow-up and returns focus to the trigger. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-text`
- `--density-control-height`
- `--density-control-padding-x`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-control-padding`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-10`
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
- [J3TimePicker](https://j3w1.github.io/theme/components/j3timepicker/)
- [J3Select](https://j3w1.github.io/theme/components/j3select/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
- [J3Field](https://j3w1.github.io/theme/components/j3field/)
