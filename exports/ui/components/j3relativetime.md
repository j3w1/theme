# @j3w1/ui 5.0.0-alpha.0 — J3RelativeTime

Theme 4.0.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3relativetime/)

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

## Keyboard

The time is one tab stop. Focusing it shows its short local time in the tooltip at once; Escape hides the tooltip, and leaving the time hides it.

## Accessibility

Renders a time element whose datetime attribute holds the exact instant in ISO 8601 and whose text is the elapsed time in whole minutes: Now (also for a future time), then 3 min ago under an hour, 4 hr ago under a day, the weekday and 24-hour time (Wed 19:02) under six days, then the month and day (Nov 3). Hovering for 500 ms, focusing or tapping the time shows a J3Tooltip with the short local time, the weekday and 24-hour time (Thu 07:57), and while shown the time is described by it. Times are shown in the provider's timeZone, else Asia/Shanghai, also when the provider names a zone Intl does not know (such as UTC+8), never in raw ISO or UTC text. The wording is always English whatever the provider locale: the weekday and 24-hour time as en-GB writes them (Thu 07:57), the month and day as en-US does (Nov 3). The label reads the clock only once mounted: the server and the hydrating first render show the absolute date and time (Dec 31, 07:57), which depend only on time and the zone, so hydration matches as long as the time prop is the same on the server and the client; pass a fixed instant from your data, never a Date.now() read while rendering; on mount it shows the relative label and reads the clock again every 30 s, and the timer stops when it unmounts. A time that names no instant shows Unknown time with no tooltip and no tab stop. The time is v5 text rose at 12 px on an 18 px line with tabular figures and a 1 px v5 thumb-expanded rule under it; keyboard focus draws the one 1 px solid v5 focus ring 2 px outside its edge, never after a mouse press. Selection follows the provider and defaults to on for content.

## Focus ring

- The time (tabindex 0): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `time` | `string \| number \| Date` | Yes | — |
| `selectable` | `boolean \| "all"` | No | — |

## Tokens

- `--color-v5-focus`
- `--color-v5-text`
- `--color-v5-thumb-expanded`
- `--v5-size-hair`
