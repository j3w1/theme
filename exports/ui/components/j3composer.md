# @j3w1/ui 5.0.0-alpha.0 — J3Composer

Theme 5.0.0-alpha.0 · Messaging > Conversations

[Documentation](https://j3w1.github.io/theme/components/j3composer/)

Review and send a multi-line reply without losing a local draft.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Composer } from "@j3w1/ui";

const reply = ref("");
const sent = ref<string[]>([]);

function onSend(text: string): void {
  sent.value.push(text);
  reply.value = "";
}
</script>

<template>
  <J3Composer
    v-model="reply"
    label="Reply"
    state="draft"
    attach
    @send="onSend"
  />
</template>
```

## Usage

Enter submits a non-empty draft. Shift and Enter insert a line. The caller clears text only after accepting the send.

### Do and don't

- Do: Keep Attach and Send anchored to the bottom edge as the draft grows across multiple lines.
- Don't: Don’t show a native browser scrollbar inside the rounded composer frame.

### On phones

The reply field stays above the keyboard. Voice and send share one bottom-aligned action.

## States

- Empty · mic
- Typing · send
- Sending
- Disabled (38%)

## Keyboard

Tab visits the enabled controls in source order: emoji button (J3Button's ring), message textarea (whose 1 px pill border turns v5 active red on any focus with no outer outline), any actions slot controls, attach button (J3Button's ring), camera button while empty (J3Button's ring), and the round primary record or send button (1 px solid v5 focus ring 1 px outside its edge). Pressing Enter sends a non-empty draft on every device including phones unless IME composition is active or Shift is held; Shift+Enter inserts a newline. Submitting commits a lazy draft before emitting send. A lock (disabled, readonly or loading) commits a lazy draft when it arrives, unless the same update gave the composer new text, which then wins. With v-model.lazy, give each conversation its own key: without one, an update that both locks the composer and switches to a chat with the same saved text saves the draft there. Replacing a keyed composer drops a draft that was not committed yet. The caller clears modelValue after accepting the draft. If the caller declines it, edit the retained draft before retrying. Repeated Enter and the Enter key confirming IME text do not submit.

## Accessibility

Pill reply composer (40 px minimum height, 20 px pill radius, 1 px color.v5.line border on color.v5.track) pairing bottom-anchored 32 px icon actions (emoji, attach, and camera while empty) with a multi-line textarea (14 px lead size, 20 px line height, 38 px minimum height, enterkeyhint="send") inside a named J3ScrollArea whose viewport caps auto-growth at 170 px (calc(9 * 18px + 8px)) before scrolling under the themed bar without a native scrollbar. Beside the pill sits a 40 x 40 px round primary button with a 20 px icon that switches between Record voice message (when voice is enabled and draft is empty) and Send (when typing or voice is disabled, disabled while empty), or shows a busy arc with aria-busy while loading (making the textarea read-only). Optional state renders a status caption above the row (draft, Agent-proposed draft in color.v5.violet, Approved in color.v5.green, On hold in color.v5.gold). Emits attach without a built-in attachment preview interface. Supports v-model modifiers (.trim, .lazy) via useTextModel and exposes focus(). Selection follows the provider and defaults to on for content.

## Focus ring

- The emoji button inside the pill (when emoji is enabled): J3Button's ring.
- The message draft textarea: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The attach file button inside the pill (when attach is enabled): J3Button's ring.
- The camera button inside the pill (when camera is enabled and draft is empty): J3Button's ring.
- The primary record or send button beside the pill: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — |
| `label` | `string` | No | — |
| `state` | `"draft" \| "proposed" \| "approved" \| "held" \| (string & {})` | No | — |
| `placeholder` | `string` | No | — |
| `disabled` | `boolean` | No | `false` |
| `loading` | `boolean` | No | `false` |
| `attach` | `boolean` | No | `true` |
| `camera` | `boolean` | No | `true` |
| `emoji` | `boolean` | No | `true` |
| `voice` | `boolean` | No | `true` |
| `readonly` | `boolean` | No | `false` |
| `lang` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `send` | `value: string` |
| `attach` | — |
| `camera` | — |
| `emoji` | — |
| `record` | — |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## Tokens

- `--color-v5-active`
- `--color-v5-ghost-hover`
- `--color-v5-gold`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-lead`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3ChatRow](https://j3w1.github.io/theme/components/j3chatrow/)
- [J3MessageList](https://j3w1.github.io/theme/components/j3messagelist/)
- [J3MessageBubble](https://j3w1.github.io/theme/components/j3messagebubble/)
