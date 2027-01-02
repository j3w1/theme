# @j3w1/ui 5.8.1 — J3Banner

Theme 5.8.1 · Feedback > Messages

[Documentation](https://j3w1.github.io/theme/components/j3banner/)

Keep a workspace-wide condition visible above affected controls.

## Example

```vue
<script setup lang="ts">
import { J3Banner, J3Stack } from "@j3w1/ui";

const items = [
  { state: "info" as const, title: "Read only" },
  { state: "warning" as const, title: "Check the address" },
  { state: "error" as const, title: "Save failed" },
  { state: "ok" as const, title: "Draft saved" },
];
</script>

<template>
  <J3Stack>
    <J3Banner
      v-for="item in items"
      :key="item.state"
      :state="item.state"
      :title="item.title"
    />
  </J3Stack>
</template>
```

## Usage

Show one banner per active condition. Keep the action and the explanation together. Use a toast for short confirmations.

### Do and don't

- Do: Offer a concrete action when the reader can resolve the issue.
- Do: Show one banner per condition and update or dismiss it as the condition changes.
- Don't: Do not rely on colour alone to explain a result.
- Don't: Do not stack multiple banners for the same condition.

### On phones

Actions wrap beneath a long notice to preserve the full message.

### Anatomy

1. **Message** applies to the current view.
2. **Action** resolves or dismisses the notice.

## States

- The component has one state; the examples above show it.

## Keyboard

Adds no tab stop when rendered without actions, retry, closable or details. Optional details toggle, Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

## Accessibility

Exposes role status by default and role alert when state resolves to a danger tone (error, failed, fail, down, busy or danger). Renders a workspace-wide status banner with an 8 % tinted fill, 1 px 30 % frame, bold hue-tinted title and decorative 14 px leading J3Icon (aria-hidden; note, check, warning or close) from its own hue over v5 canvas (v5 sky, v5 green, v5 gold or v5 danger), with v5 rose supporting copy stacked beneath the title (or inline when inline is true) at 11.5 px / 1.5 UI typography and 6 / 9 px padding (4 / 8 px when inline). Dismissal is controlled by the caller through closable and the close event. Optional technical details render through a private internal inline toggle (not exported). Selection follows the provider, defaults to on for content, and forwards to composed icon and button children.

## Focus ring

- The details toggle button: 1 px solid v5 focus red, 1 px inside its edge.
- The Retry button: J3Button's ring.
- The Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "merged" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "needs-you" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down" \| "danger"` | No | `"info"` | Current interaction or workflow state. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `overlay` | `boolean` | No | `false` | Layer the banner over a positioned frame or picture so showing or dismissing it moves nothing. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-selected`
- `--color-v5-sky`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
