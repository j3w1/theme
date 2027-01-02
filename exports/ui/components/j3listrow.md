# @j3w1/ui 5.8.1 — J3ListRow

Theme 5.8.1 · Data display > Lists

[Documentation](https://j3w1.github.io/theme/components/j3listrow/)

Align a record name with metadata and a trailing value.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3ListRow } from "@j3w1/ui";

const active = ref(false);
</script>

<template>
  <J3ListRow
    title="Order R14"
    meta="18 labels · Today"
    value="$84"
    interactive
    :active="active"
    @select="active = !active"
  />
</template>
```

## Usage

Enable interactive only when selecting the row does something. Keep independent actions in the actions slot.

### Do and don't

- Do: Keep trailing actions separate from the row target.
- Don't: Do not let a status replace the name of the record.

### On phones

Swipe to reveal row actions or use the visible actions button.

### Anatomy

1. **Name** identifies the record.
2. **Details and** actions stay alongside it when space permits.

## States

- The component has one state; the examples above show it.

## Keyboard

A static row adds no tab stop. When interactive, href (passing URL safety), or an activate listener is present, the row renders a full-row overlay control (.j3-row-action) as a single tab stop drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only; nested controls in actions remain separate tab stops above the overlay, and on coarse pointers the mobile actions toggle (.j3-row-more) draws J3Button's focus ring. Disabled rows set aria-disabled on the hit-testable root, keep static text exposed to assistive technology, mark the actions container inert, disable the built-in row action and mobile toggle, and remove slotted controls in leading, content and trailing slots from the tab order while blocking activation and moving focus out if already focused.

## Accessibility

Aligns a record title, optional metadata and detail lines, optional leading slot or J3Status state, trailing value/time/J3Badge count column, and optional independent actions. Standalone rows use 5 / 10 px padding, 8 px gaps, a 1 px v5 line bottom border, and 11.5 px mono UI text (1.5 line height); titles use bold v5 text ink when paired with metadata (resting in v5 text rose when title-only), metadata uses 11 / 16 px v5 subtle darker-rose ink (v5 text rose when active), active rows expose aria-current="true" (with Highlight/HighlightText under forced-colors on enabled rows), and unread rows carry a leading 6 px unread dot (non-colour mark, preserved under forced-colors) plus a brighter bold v5 bright rose title. Safe href values (http/https with host, mailto, anchors, queries, relative paths) render an anchor with external target and noopener noreferrer for absolute http(s); unsafe schemes (javascript:, data:, vbscript:, file:, ftp:, tel:, blob:, network-path //, control chars) are refused and fall back to a button when otherwise actionable or a plain row. Clickable rows lift to v5 hover under pointer; disabled rows fade to 38 % with a 1 px v5 disabled border, not-allowed cursor on the hit-testable root, blocked activation, and never lift on hover. On coarse pointers with an actions slot, swipe left/right or use the visible actions toggle button to reveal actions. Selection follows the provider and defaults to on for content.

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
- `--color-v5-track`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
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

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ActivityRow](https://j3w1.github.io/theme/components/j3activityrow/)
