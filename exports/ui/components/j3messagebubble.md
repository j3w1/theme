# @j3w1/ui 5.0.0-alpha.0 — J3MessageBubble

Theme 5.0.0-alpha.0 · Messaging > Conversations

[Documentation](https://j3w1.github.io/theme/components/j3messagebubble/)

Represent one message, its translation and its delivery state.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Card, J3Link, J3MessageBubble } from "@j3w1/ui";
import parcel from "./assets/parcel.svg";

const note = ref("");
const upload = ref<"failed" | "sent">("failed");
</script>

<template>
  <div class="variants">
    <div role="list" aria-label="Message bubble variants">
      <small class="caption">Edited message</small>
      <J3MessageBubble
        text="Updated the Ember syntax contrast ratios on #000000."
        time="09:12"
        state="edited"
        :reactions="['✓ 3', '🔥 1']"
        @react="note = 'Reaction selected'"
      />
      <small class="caption own">Reply</small>
      <J3MessageBubble
        text="Checked every token."
        reply="Ana · Updated the Ember syntax contrast ratios on #000000."
        time="09:14"
        state="read"
        own
      />
      <small class="caption">Link preview &amp; file attachment</small>
      <J3MessageBubble text="Release notes" time="09:15" position="first">
        Release notes · <J3Link href="#main" label="docs/changelog" />
        <J3Card title="Release 5.0.0">Components, motion tokens, Ember scheme.</J3Card>
      </J3MessageBubble>
      <J3MessageBubble text="Signed tarball" file="j3w1-ui-5.0.0.tgz" size="412 KB" time="09:16" position="last" />
      <small class="caption">Review an image</small>
      <J3MessageBubble text="Review the package" :image="parcel" alt="Packing slip" time="09:17">
        <template #actions>
          <J3Button variant="primary" @click="note = 'Approved locally'">Approve</J3Button>
          <J3Button @click="note = 'On hold'">Hold</J3Button>
        </template>
      </J3MessageBubble>
      <small class="caption own">Delivery exceptions</small>
      <J3MessageBubble
        text="Uploading build"
        :state="upload"
        error="Network timeout"
        time="09:18"
        own
        @retry="upload = 'sent'"
      />
      <J3MessageBubble state="deleted" time="09:19" own />
    </div>
    <small role="status">{{ note }}</small>
  </div>
</template>

<style scoped>
.variants {
  width: min(100%, 560px);
  margin-inline: auto;
  padding-bottom: var(--v5-size-space-6);
}

.caption {
  display: block;
  margin-block: 12px 0;
  color: var(--color-v5-subtle);
  font-size: 11px;
  line-height: 1rem;
}

.caption:first-child {
  margin-top: 0;
}

/* Only for the layout of this page: the bubbles stand 8 px apart, as in a J3MessageList. An app uses the list. */
.variants :deep(.j3-message-bubble:not(.j3-message-bubble--grouped)) {
  margin-top: var(--v5-size-space-8);
}

.caption.own {
  text-align: end;
}
</style>
```

## Usage

Keep delivery metadata inside the bubble. A failed message offers Retry. Interactive or image content uses square corners.

### Do and don't

- Do: Keep a reply beside the message it quotes.
- Don't: Avoid repeating the sender on consecutive messages.

### On phones

Time and delivery state stay inside the bubble and sender notes wrap.

### Anatomy

1. **Sender** identifies the first message in a group.
2. **Body** and quoted replies use Inter. Code stays in Hack.
3. **Time** and delivery marks follow the last line when space allows.

## States

- Incoming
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

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Text to display. |
| `own` | `boolean` | No | `false` | Mark this message as outgoing. |
| `sender` | `string` | No | — | Name of the person who sent the message. |
| `senderNote` | `string` | No | — | Additional context beside the sender. |
| `senderColor` | `string` | No | — | Colour used for the sender name. |
| `time` | `string` | No | — | Short time displayed with the entry. |
| `state` | `"sending" \| "sent" \| "delivered" \| "read" \| "edited" \| "deleted" \| "held" \| "failed" \| "unclear" \| "marked" \| "draft" \| "stopped"` | No | — | Current interaction or workflow state. |
| `image` | `string` | No | — | Source of the displayed image. |
| `images` | `readonly string[]` | No | — | Image sources in display order. |
| `media` | `readonly string[]` | No | — | Another name for images, read when images is empty. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `translation` | `string` | No | — | Translated message below the original. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `position` | `"single" \| "first" \| "middle" \| "last"` | No | — | Placement within the surrounding group. |
| `group` | `string` | No | — | Group label or grouping key. |
| `reply` | `string` | No | — | Earlier message being answered. |
| `quote` | `J3MessageQuote` | No | — | Earlier message shown above the reply. |
| `reactions` | `readonly J3MessageReaction[]` | No | — | Reactions attached to the message. |
| `file` | `string` | No | — | Attached file name or record. |
| `size` | `string` | No | — | File size shown beside the attached file, as text. |
| `error` | `string` | No | — | Display the supplied error message. |
| `link` | `J3MessageLink` | No | — | Destination or preview attached to this item. |
| `forward` | `boolean` | No | `false` | Allow forwarding the message. |
| `system` | `boolean` | No | `false` | Present this as a system message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |
| `meta` | — | Supporting information for the entry. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `zoom` | `src: string` | Emits the image or zoom request. |
| `react` | `reaction: J3MessageReaction` | Fires when the user requests react. |
| `forward` | — | Fires when the user requests forward. |
| `quote` | `quote: J3MessageQuote` | Fires when the user requests quote. |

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
- `--hair`
- `--v5-size-bubble`
- `--v5-size-chip-height`
- `--v5-size-control-height`
- `--v5-size-gap`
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
