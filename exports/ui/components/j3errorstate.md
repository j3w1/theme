# @j3w1/ui 5.0.0-alpha.0 — J3ErrorState

Theme 5.0.0-alpha.0 · Feedback > States

[Documentation](https://j3w1.github.io/theme/components/j3errorstate/)

Keep a failure, its cause and the next action in one compact block.

## Example

```vue
<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from "vue";
import { J3ErrorState, J3Stack } from "@j3w1/ui";

const details = "GET /releases/v5.0.0 → 504 Gateway Timeout\nhost: registry.example.org · elapsed: 10,004 ms · attempt: 1 of 3";
const message = ref("");
const opened = useTemplateRef<HTMLElement>("opened");

// The second card starts with its details open, to show both views side by side.
onMounted(() => opened.value?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.click());
</script>

<template>
  <J3Stack :gap="14" style="width: 100%; max-width: 580px">
    <J3ErrorState
      title="Could not load release list"
      message="The package registry did not answer within 10 s."
      :details="details"
      retry
      @retry="message = 'Retry requested · 1'"
    />
    <div ref="opened">
      <J3ErrorState
        title="Could not load release list"
        message="The package registry did not answer within 10 s."
        :details="details"
        retry
        @retry="message = 'Retry requested · 2'"
      />
    </div>
    <small v-if="message" role="status">{{ message }}</small>
  </J3Stack>
</template>
```

## Usage

Retry the failed operation without losing the draft. Place technical detail behind the disclosure.

### Do and don't

- Do: Use the bare warning triangle with a clear Retry action and collapsible mono details.
- Don't: Don’t enclose the warning icon inside a circle or square badge, or dump raw stack traces inline by default.

### On phones

Read the reason first and tap Retry without expanding technical details.

### Anatomy

1. **Warning symbol** marks the failure.
2. **Message** explains the problem.
3. **Retry** repeats the action when recovery is possible.

## States

- Block (details closed)
- Inline one-line

## Keyboard

Tab moves through Retry, any actions-slot controls, the Show details / Hide details toggle and Dismiss in source order. Enter and Space activate each button; toggling details updates aria-expanded and reveals or hides the linked details block.

## Accessibility

Always exposed with role alert when displaying an error so assistive technology announces it. Also acts as a client-side Vue 3 onErrorCaptured error boundary: any error thrown by a descendant in the default slot on the client is captured (stopping propagation to app.config.errorHandler), emits error, renders the block error fallback exposing the error message, stack in details (unless details prop is explicitly passed, including details="" to suppress details), and Retry, and recovers via Retry or the exposed reset() method; during SSR, child errors propagate to the server error handler rather than being suppressed without a fallback. With boundary true, healthy default-slot children render transparently with no error chrome until a descendant throws. The block form (inline false, and any captured boundary error) applies title, message or default slot, details, retry, closable, boundary and actions slot, centred vertically and horizontally within a 32ch copy measure (decision 287 / Analyst A35), rendering a 16 px decorative danger warning triangle with a soft v5 accent drop shadow, bold heading title at 13 / 20 px (defaulting to "Couldn’t finish"), rose message or default slot at 13 / 18 px, a primary Retry button, optional actions slot, a tertiary Show details / Hide details toggle wired to the details pre block with aria-expanded and aria-controls (and a rotating triangle indicator that turns v5 active when open), and an optional Dismiss button labelled "Dismiss". Technical details live in their own full-width left-aligned black monospace pre block with a 1 px v5 track frame at 12 / 18 px, never inside the message prose. The inline form (inline true, when no boundary error is captured) renders one frameless 24 px quiet line with a 14 px danger warning icon, danger title (falling back to the default slot or message when title is omitted, else "Couldn’t finish"), muted middot separator hidden from assistive technology, heading-ink tertiary Retry button, actions slot and optional Dismiss button; both block and inline layouts always render the danger warning icon, and details apply to the block form and to captured boundary errors. Selection follows the provider and defaults to on for content.

## Focus ring

- The Retry button (primary J3Button): 1 px solid v5 focus red, 1 px outside its edge.
- The inline Retry button (tertiary J3Button): J3Button's ring.
- The Show details toggle button: J3Button's ring.
- The Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading for the content. |
| `message` | `string` | No | — | Message to show the reader. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"error"` | Current interaction or workflow state. |
| `inline` | `boolean` | No | `false` | Use the compact inline presentation. |
| `closable` | `boolean` | No | `false` | Provide a dismiss button. |
| `details` | `string` | No | — | Additional context or error details. |
| `retry` | `boolean` | No | `false` | Offer another attempt after an error. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `boundary` | `boolean` | No | `false` | Render the default slot and show the error state only after something inside it throws. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `close` | — | Fires when the user requests close. |
| `retry` | — | Emits the request to retry the operation. |
| `error` | `err: unknown` | Emits the error returned by the operation. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `reset` | — | `void` | Clear the caught error and render the default slot again. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-text`
- `--color-v5-track`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3Alert](https://j3w1.github.io/theme/components/j3alert/)
- [J3Banner](https://j3w1.github.io/theme/components/j3banner/)
- [J3Toast](https://j3w1.github.io/theme/components/j3toast/)
- [J3Progress](https://j3w1.github.io/theme/components/j3progress/)
- [J3RouteProgress](https://j3w1.github.io/theme/components/j3routeprogress/)
- [J3LoadingIndicator](https://j3w1.github.io/theme/components/j3loadingindicator/)
- [J3Skeleton](https://j3w1.github.io/theme/components/j3skeleton/)
- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
