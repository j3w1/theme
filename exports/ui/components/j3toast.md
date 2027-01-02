# @j3w1/ui 5.8.1 — J3Toast

Theme 5.8.1 · Feedback > Messages

[Documentation](https://j3w1.github.io/theme/components/j3toast/)

Acknowledge a completed action without moving keyboard focus.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Stack, J3Toast } from "@j3w1/ui";

const showSaved = ref(true);
const upload = ref<"failed" | "complete" | "closed">("failed");
</script>

<template>
  <J3Stack style="width: min(100%, 330px)">
    <J3Toast v-if="showSaved" state="ok" title="Settings saved." closable @close="showSaved = false" />
    <J3Toast state="busy" title="Uploading tarball" :progress="68" />
    <J3Toast v-if="upload === 'failed'" state="error" title="Upload timed out." retry @retry="upload = 'complete'" />
    <J3Toast v-else-if="upload === 'complete'" state="ok" title="Upload complete." closable @close="upload = 'closed'" />
  </J3Stack>
</template>
```

## Usage

Use a short status. Keep recovery actions available on the original page after dismissal.

### Do and don't

- Do: Use toasts for brief feedback and busy uploads with 2 px progress.
- Don't: Never auto-dismiss critical errors before the user can read or retry them.

### On phones

Transient feedback sits above bottom navigation and the keyboard.

### Anatomy

1. **Status** marks the outcome.
2. **Message** describes the result without interrupting the current task.

## States

- Success
- Busy (3 px solid red)
- Danger

## Keyboard

Adds no tab stop when rendered without actions, retry, closable or details, and never steals keyboard focus when appearing. Optional details toggle, tertiary Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

## Accessibility

Exposes role status by default (including busy mode) and role alert when a non-busy toast resolves to a danger tone. Width caps at 330 px (min(100%, 330px)) with an 8 % tinted fill, 1 px 30 % frame, regular-weight hue-tinted title, decorative 14 px leading J3Icon (aria-hidden) and v5 rose copy at 12 / 18 px, rising 8 px over v5.motion (disabled under prefers-reduced-motion or a provider with motion reduce). Setting state to "busy" or supplying a finite progress value switches to the info-tinted busy layout pairing a decorative 12 px J3LoadingIndicator (aria-hidden) with the status text (or aria-label "Loading" when no title, message or progress is provided), an optional "(N%)" suffix clamped to 0–100 and a bottom-edge 2 px J3Progress bar whose numeric readout is hidden; busy mode omits details and Retry while keeping the root, actions slot and Dismiss button persistently mounted across transitions. Positive finite duration schedules a client-only auto-dismiss timer (chunked safely past the 32-bit timer limit) that emits close, resets on duration, message, title or state changes, cancels on manual Dismiss and cleans up on unmount (never started during SSR). In non-busy mode, optional Retry renders as a trailing tertiary J3Button, Dismiss uses a tertiary icon-only J3Button labelled "Dismiss", and details use a private internal inline toggle. Selection follows the provider, defaults to on for content, and forwards to all composed children.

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
| `duration` | `number` | No | — | Duration in milliseconds. |
| `progress` | `number` | No | — | Current completion value. |
| `floating` | `boolean` | No | `false` | Float above the viewport corner so showing or dismissing the toast moves nothing. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when Dismiss is pressed or the duration ends. |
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
- `--v5-motion-motion`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-progress-height`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
