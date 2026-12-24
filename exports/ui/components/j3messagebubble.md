# @j3w1/ui 5.0.0-alpha.0 — J3MessageBubble

Theme 5.0.0-alpha.0 · Messaging > Conversations

[Documentation](https://j3w1.github.io/theme/components/j3messagebubble/)

Represent one message, its translation and its delivery state.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3MessageBubble, J3Stack } from "@j3w1/ui";

const state = ref<"failed" | "sending">("failed");
</script>

<template>
  <J3Stack :gap="8">
    <J3MessageBubble sender="Ana" text="Please confirm the carton count." time="15:20" />
    <J3MessageBubble text="Confirmed, 14 cartons." own state="read" time="15:21" />
    <J3MessageBubble
      text="Uploading build"
      :state="state"
      own
      time="15:22"
      error="Network timeout"
      @retry="state = 'sending'"
    />
  </J3Stack>
</template>
```

## Usage

Keep delivery metadata inside the bubble. A failed message offers Retry. Interactive or image content uses square corners.

### Do and don't

- Do: Use
- Do: square
- Do: whenever a bubble embeds buttons, fields, or cards.
- Don't: Don’t repeat sender avatar and name on every consecutive bubble in the same group.

### On phones

Time and delivery state stay inside the bubble and sender notes wrap.

## States

- Incoming (#0d0707)
- Sent and read
- Square (controls)

## Keyboard

Plain bubbles add no tab stop. Reply quotes (-3 px ring), media grid photos (-2 px ring), validated link cards (2 px ring), forward buttons (2 px ring), reaction chips (2 px ring) and failed-message Retry J3Buttons (2 px ring) are native interactive controls in source order; the built-in image preview modal traps Tab and Shift+Tab within its focusable controls and pressing Escape closes it and returns focus to the triggering photo.

## Accessibility

Renders a role listitem when standalone (and omits nested role listitem inside J3MessageList) whose aria-label combines sender, senderNote, time and state (or "deleted") so truncated notes are still read in full without native title attributes. Message body, quoted text and translations use Inter sans (--v5-type-font-sans) while code inside messages, sender names, times, ticks and badges stay Hack Nerd Font (--v5-type-mono). Incoming bubbles fill color.v5.raised with a 1 px color.v5.line frame; own bubbles fill color.v5.message-own with a 1 px color.v5.frame-hover frame; failed bubbles draw a 2 px color.v5.danger frame inside the bubble's box without layout shift; deleted bubbles drop the frame and render italic muted text; system messages render a centred color.v5.track pill. Link cards validate url through safeUrl/linkAttrs (refusing javascript:, data:, vbscript:, file:, ftp:, tel:, blob:, network-path //host and control characters): refused URLs render as a plain role group with no anchor, while valid URLs wrap an anchor in J3Tooltip showing the full destination. Media grids show up to 4 photos with a +N color.v5.media-scrim (D-072) overlay and color.v5.heading text (with the 4th cell naming photo 4 of N plus remaining count) and emit zoom, opening the built-in preview dialog only when no parent zoom listener is attached. Delivery states show J3LoadingIndicator for sending, accessible tick labels (Sent, Delivered, Read in color.v5.green) for own ticks, and J3Status for held, failed, unclear, marked, draft and stopped, positioned by CSS anchor layout with a static fallback. Selection follows the provider (forwarded to nested J3Status, J3LoadingIndicator and slotted children, and honoured by quote text) and defaults to on for content.

## Focus ring

- A reply quote button: 1 px solid v5 focus red, 3 px inside its edge.
- A media grid photo button: 1 px solid v5 focus red, 2 px inside its edge.
- A validated link card anchor: 1 px solid v5 focus red, 2 px outside its edge.
- The forward button: 1 px solid v5 focus red, 2 px outside its edge.
- A reaction chip button: 1 px solid v5 focus red, 2 px outside its edge.
- The Retry button on a failed message: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `text` | `string` | No | — |
| `own` | `boolean` | No | `false` |
| `sender` | `string` | No | — |
| `senderNote` | `string` | No | — |
| `senderColor` | `string` | No | — |
| `time` | `string` | No | — |
| `state` | `"sending" \| "sent" \| "delivered" \| "read" \| "edited" \| "deleted" \| "held" \| "failed" \| "unclear" \| "marked" \| "draft" \| "stopped"` | No | — |
| `image` | `string` | No | — |
| `images` | `readonly string[]` | No | — |
| `media` | `readonly string[]` | No | — |
| `alt` | `string` | No | — |
| `translation` | `string` | No | — |
| `lang` | `string` | No | — |
| `position` | `"single" \| "first" \| "middle" \| "last"` | No | — |
| `group` | `string` | No | — |
| `reply` | `string` | No | — |
| `quote` | `J3MessageQuote` | No | — |
| `reactions` | `readonly J3MessageReaction[]` | No | — |
| `file` | `string` | No | — |
| `size` | `string` | No | — |
| `error` | `string` | No | — |
| `link` | `J3MessageLink` | No | — |
| `forward` | `boolean` | No | `false` |
| `system` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |
| `meta` | — |

| Event | Payload |
| --- | --- |
| `retry` | — |
| `zoom` | `src: string` |
| `react` | `reaction: J3MessageReaction` |
| `forward` | — |
| `quote` | `quote: J3MessageQuote` |

## Tokens

- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-frame-hover`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-link`
- `--color-v5-media-scrim`
- `--color-v5-message-own`
- `--color-v5-money-out`
- `--color-v5-muted`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-size-bubble`
- `--v5-size-chip-height`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-joined`
- `--v5-size-link-icon-gap`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-reading`
- `--v5-type-font-sans`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3ChatRow](https://j3w1.github.io/theme/components/j3chatrow/)
- [J3MessageList](https://j3w1.github.io/theme/components/j3messagelist/)
- [J3Composer](https://j3w1.github.io/theme/components/j3composer/)
