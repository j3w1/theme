# @j3w1/ui 5.0.0-alpha.0 — J3ErrorState

Theme 4.0.0 · Feedback > States

[Documentation](https://j3w1.github.io/theme/components/j3errorstate/)

## Example

```vue
<script setup lang="ts">
import { J3ErrorState, J3Stack } from "@j3w1/ui";

function onRetry(): void {}
</script>

<template>
  <J3Stack>
    <J3ErrorState
      title="Request failed"
      message="Check the connection."
      details="504 Gateway Timeout"
      retry
      @retry="onRetry"
    />
    <J3ErrorState
      title="Could not load metrics"
      inline
      retry
      @retry="onRetry"
    />
  </J3Stack>
</template>
```

## Keyboard

Tab moves through Retry, any actions-slot controls, the Show details / Hide details toggle and Dismiss in source order. Enter and Space activate each button; toggling details updates aria-expanded and reveals or hides the linked details block.

## Accessibility

Always exposed with role alert so assistive technology announces the error. The block form is centred vertically and horizontally within a 32ch copy measure (decision 287 / Analyst A35), rendering a 16 px decorative warning triangle in v5 danger with a soft v5 accent drop shadow, bold heading title at 13 / 20 px (defaulting to "Couldn’t finish"), rose message or default slot at 13 / 18 px, a primary Retry button, optional actions slot, a tertiary Show details / Hide details toggle wired to the details pre block with aria-expanded and aria-controls (and a rotating triangle indicator that turns v5 active when open), and an optional Dismiss button labelled "Dismiss". Technical details live in their own full-width left-aligned black monospace pre block with a 1 px v5 track frame at 12 / 18 px, never inside the message prose. The inline form renders one frameless 24 px quiet line with a 14 px danger warning icon, danger title, muted middot separator hidden from assistive technology and a heading-ink tertiary Retry button. Selection follows the provider and defaults to on for content.

## Focus ring

- The Retry button (primary J3Button): 1 px solid v5 focus red, 1 px outside its edge.
- The Show details toggle button: J3Button's ring.
- The Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"error"` |
| `inline` | `boolean` | No | `false` |
| `closable` | `boolean` | No | `false` |
| `details` | `string` | No | — |
| `retry` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `close` | — |
| `retry` | — |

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
