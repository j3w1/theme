# @j3w1/ui 5.8.1 — J3ActivityRow

Theme 5.8.1 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3activityrow/)

Explain what changed, when it happened and how to recover.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3ActivityRow, J3Button } from "@j3w1/ui";

const state = ref<"failed" | "ok">("failed");
</script>

<template>
  <J3ActivityRow
    title="Packing list"
    meta="Last sync"
    time="14:25"
    :state="state"
  >
    <template #actions>
      <J3Button v-if="state === 'failed'" @click="state = 'ok'">Retry</J3Button>
    </template>
  </J3ActivityRow>
</template>
```

## Usage

A failed row should offer a relevant retry action. Keep the time short and preserve the original record.

### Do and don't

- Do: Put the event first and its time at the end.
- Don't: Do not let a status replace the name of the record.

### On phones

Open row actions from the visible control when swiping is inconvenient.

### Anatomy

1. **Actor** and action describe the event.
2. **Time** places the event in context.

## States

- The component has one state; the examples above show it.

## Keyboard

A static activity row adds no tab stop. When interactive, href (passing URL safety), or an activate listener is present, the row renders a full-row overlay control (.j3-row-action) as a single tab stop drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only; nested controls such as Retry in actions remain independent tab stops, and on coarse pointers the mobile actions toggle (.j3-row-more) draws J3Button's focus ring. Disabled rows set aria-disabled on the hit-testable root, keep static text exposed to assistive technology, mark the actions container inert, disable the built-in row action and mobile toggle, and remove slotted controls in leading, content and trailing slots from the tab order while blocking activation and moving focus out if already focused.

## Accessibility

Shares the compact row layout (5 / 10 px padding, 8 px gaps, 1 px v5 line bottom border, 11.5 px mono text at 1.5 line height) tailored for activity and sync history: leading J3Status state (or leading slot), bold v5 item-title at rest, a leading 6 px unread dot (non-colour mark, preserved under forced-colors) plus brighter bold v5 bright rose title when unread, 11 / 16 px v5 subtle darker-rose metadata and short trailing timestamp, and an actions slot for recovery actions such as Retry. Active rows expose aria-current="true" (with Highlight/HighlightText under forced-colors on enabled rows). Safe href handling, clickable v5 hover lift, disabled guard (38 % opacity, 1 px v5 disabled border, not-allowed cursor on the hit-testable root, never lifts on hover), and coarse-pointer swipe/toggle row actions match J3ListRow. Selection follows the provider and defaults to on for content.

## Focus ring

- The row action overlay (when interactive, href, or activate is set): 1 px solid v5 focus red, 2 px outside its edge.
- The mobile actions toggle (coarse pointer, when actions slot is set): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `value` | `string \| number` | No | — | Current value to display. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — | Current interaction or workflow state. |
| `detail` | `string` | No | — | Secondary text for this record. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `count` | `number` | No | — | Number of associated items. |
| `unread` | `boolean` | No | `false` | First unread entry or unread state. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `interactive` | `boolean` | No | `false` | Enable selection and keyboard interaction. |
| `href` | `string` | No | — | Make the row a link. Nested controls remain separate. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `leading` | — | Provide custom leading content. |
| `default` | — | Main content supplied by the caller. |
| `meta` | — | Supporting information for the entry. |
| `trailing` | — | Provide custom trailing content. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | — | Fires when an interactive, linked or @activate row is pressed. Listening to select alone does not make the row pressable. A disabled row does not fire. |
| `activate` | `event: MouseEvent` | Fires with the click event when the row is pressed, just before select. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
