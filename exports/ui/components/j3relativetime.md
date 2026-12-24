# @j3w1/ui 5.0.0-alpha.0 — J3RelativeTime

Theme 5.0.0-alpha.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3relativetime/)

Show an elapsed interval while keeping the original instant available.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3RelativeTime } from "@j3w1/ui";

// Fixed instants from your data, the same on the server and the client, so hydration matches.
const published = Date.UTC(2026, 11, 19, 20, 42);
const archived = Date.UTC(2026, 11, 19, 16, 45);
const tagged = Date.UTC(2026, 10, 9, 20, 45);
</script>

<template>
  <J3Cluster>
    <J3RelativeTime :time="published" />
    <J3RelativeTime :time="archived" />
    <J3RelativeTime :time="tagged" />
  </J3Cluster>
</template>
```

## Usage

Focus the time to see its short local time. The display updates in whole minutes.

### Do and don't

- Do: Expose the exact local time on focus.
- Don't: Avoid raw timestamps in reading text.

### On phones

Focus or tap the time to reveal its full value.

### Anatomy

1. **Short label** gives the time in context.
2. **Full timestamp** appears on focus or hover.

## States

- Relative (recent)
- Tooltip (short local time)

## Keyboard

The time is one tab stop. Focusing it shows its short local time in the tooltip at once; Escape hides the tooltip, and leaving the time hides it.

## Accessibility

Renders a time element whose datetime attribute holds the exact instant in ISO 8601 and whose text is the elapsed time in whole minutes: Now (also for a future time), then 3 min ago under an hour, 4 hr ago under a day, the weekday and 24-hour time (Wed 19:02) under six days, then the month and day (Nov 3). Hovering for 500 ms, focusing or tapping the time shows a J3Tooltip with the short local time: the weekday and 24-hour time (Thu 07:57) under six days, the month, day and time (Nov 3, 19:02) from six days; while shown the time is described by it. Times are shown in the provider's timeZone, else in the reader's own zone; a zone Intl does not know counts as none, and development builds warn once about it. The wording is English by default, the weekday and 24-hour time as en-GB writes them and the month and day as en-US does, also for an English provider locale. When the provider locale is not English, the label and tooltip use that language through Intl: the weekday, time and date from Intl.DateTimeFormat, and Now, minutes and hours from Intl.RelativeTimeFormat (numeric auto, short), so de-DE shows vor 3 Min. and Do., 07:57. The label reads the clock and the reader's zone only once mounted. The server and the hydrating first render show the short date and time in the provider's timeZone (Dec 31, 07:57) or, with none, in UTC marked so (Dec 31, 23:57 UTC); both depend only on time, the zone and the locale, so hydration matches as long as the time prop is the same on the server and the client; pass a fixed instant from your data, never a Date.now() read while rendering. Server-rendered apps should set the provider timeZone so the first label is in their zone. On mount it shows the relative label and reads the clock again every 30 s, and the timer stops when it unmounts. A time that names no instant shows Unknown time with no tooltip and no tab stop. The time is v5 text rose at 12 px on an 18 px line with tabular figures and a 1 px v5 time-rule line under it; keyboard focus draws the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press. Selection follows the provider and defaults to on for content.

## Focus ring

- The time (tabindex 0): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `time` | `string \| number \| Date` | Yes | — | The moment to show, as a date, a timestamp or a date string. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-focus`
- `--color-v5-text`
- `--color-v5-time-rule`
- `--v5-size-hair`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
