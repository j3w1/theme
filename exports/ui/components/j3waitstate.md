# @j3w1/ui 5.0.0-alpha.0 — J3WaitState

Theme 5.0.0-alpha.0 · Feedback > States

[Documentation](https://j3w1.github.io/theme/components/j3waitstate/)

Describe an external dependency that prevents the next step.

## Example

```vue
<script setup lang="ts">
import { J3Stack, J3WaitState } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3WaitState
      state="waiting"
      title="Awaiting confirmation"
      message="Lin is reviewing the shipment."
    />
  </J3Stack>
</template>
```

## Usage

Name the missing condition. Do not offer a retry button when the user must wait for another person.

### On phones

The message stays centred inside the available panel.

## States

- The component has one state; the examples above show it.

## Keyboard

Adds no tab stop when rendered without actions or details. Optional details toggle, Retry and Dismiss buttons are reachable by Tab and activated with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

## Accessibility

Exposed with role status (or alert when state resolves to a danger tone). Framed on the v5 canvas with a 1 px v5 line border, 8 / 12 px padding, 56 px minimum height and 11.5 px / 1.5 UI typography, with the wrapping status chip (default state queued, labelled by title) and message or default slot centred vertically and horizontally within a 32ch measure (decision 287). Optional technical details currently render through a private internal inline toggle (not exported) that matches v1.38's disclosure layout (11.5 px / 1.6 mono inline code inside the indented disclosure body) and will be swapped for J3Disclosure when the C2-10 slice lands. Optional Retry and Dismiss buttons use J3Button. Selection follows the provider and defaults to on for content.

## Focus ring

- The details toggle button: 1 px solid v5 focus red, 1 px inside its edge.
- The Retry button: J3Button's ring.
- The Dismiss button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | — |
| `message` | `string` | No | — |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "info" \| "warn" \| "fail" \| "down"` | No | `"queued"` |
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

- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-sky`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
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

- [J3EmptyState](https://j3w1.github.io/theme/components/j3emptystate/)
- [J3ErrorState](https://j3w1.github.io/theme/components/j3errorstate/)
