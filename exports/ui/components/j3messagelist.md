# @j3w1/ui 5.7.0 — J3MessageList

Theme 5.7.0 · Messaging > Conversations

[Documentation](https://j3w1.github.io/theme/components/j3messagelist/)

Group a chronological conversation by day and sender.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import {
  J3Avatar, J3LoadingIndicator, J3MessageBubble, J3MessageList, J3Stack,
  type J3MessageId, type J3MessageItem,
} from "@j3w1/ui";

const selected = ref<J3MessageId[]>([5]);
const unreadCount = ref(2);
const transcript: J3MessageItem[] = [
  { id: 1, day: "Dec 11", sender: "Ana", text: "Grouped messages sit 2 px apart with 6 px sender-side joins.", time: "09:12" },
  { id: 2, day: "Dec 11", sender: "Ana", text: "Avatar sits beside the group’s last bubble; 12 px separates groups.", time: "09:12" },
  { id: 3, day: "Dec 11", sender: "Ana", text: "Stage 1 checks passed.", time: "09:14" },
  { id: 4, day: "Dec 11", sender: "Ana", text: "Tarball signed.", time: "09:14" },
  { id: 5, day: "Dec 11", text: "Ready to publish stage 1.", time: "09:15", state: "read", own: true },
];
</script>

<template>
  <J3Stack class="thread">
    <div class="older"><J3LoadingIndicator size="sm" label="Loading older messages" /><small>1,420 messages</small></div>
    <J3MessageList
      v-model:selected="selected"
      :messages="transcript"
      selection
      :unread="3"
      :unread-count="unreadCount"
      typing="Ana"
      :height="480"
      @latest="unreadCount = 0"
    >
      <template #message="{ message, position }">
        <div class="line" :class="{ own: message.own }">
          <span v-if="!message.own" class="slot">
            <J3Avatar v-if="position === 'last' || position === 'single'" name="AN" :size="24" />
          </span>
          <J3MessageBubble v-bind="message" class="bubble" :position="position" />
        </div>
      </template>
    </J3MessageList>
    <small role="status">{{ selected.length }} selected</small>
  </J3Stack>
</template>

<style scoped>
.thread {
  width: min(100%, 560px);
  margin-inline: auto;
}

.older {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 0;
}

.thread > small,
.older small {
  font-size: var(--v5-type-font-caption);
  line-height: calc(1.230769rem * 0.8125);
}

.older small {
  color: var(--color-v5-muted);
}

.line {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: flex-end;
  gap: 8px;
}

.line.own {
  justify-content: flex-end;
}

.slot {
  display: grid;
  flex: 0 0 24px;
  width: 24px;
}

.bubble {
  flex: 1;
  min-width: 0;
}
</style>
```

## Usage

Keep messages in order and identify the first unread one by id. Use the jump button to return to the latest message. Pass multiSelect (off by default) with v-model:selected for standard multi-select: hidden-until-hover checkboxes, selection mode on first tick or touch long-press, Shift+click and Shift+Space ranges, Escape/Done exit, filtered Select all, and polite count announcements.

### Do and don't

- Do: Use J3MessageList for thread chrome and grouping, and J3MessageBubble for individual message layouts.
- Don't: Don’t hijack user scroll position when the user has scrolled up to read earlier messages (show jump-to-latest instead).

### On phones

Day labels stick while messages scroll. Tap the latest control to return to the end.

### Anatomy

1. **Date** markers group messages by day.
2. **Unread marker** identifies the first new message.
3. **Jump action** returns to the latest message.

## States

- Typing indicator
- Jump to latest

## Keyboard

The thread scrolls inside J3ScrollArea: when messages overflow, its viewport is one tab stop with arrow, Page Up, Page Down, Home, End and Space scrolling. When hasMore is set, Load earlier is a J3Button tab stop; when selection is enabled, each message adds a J3Checkbox tab stop; when scrolled up or unreadCount is positive, the jump-to-latest button is one tab stop (1 px solid v5 focus ring 2 px outside its edge) and recovers focus deterministically into the thread when activating it removes the button. Interactive parts inside each J3MessageBubble keep their own tab stops in source order.

## Accessibility

Renders a chronological conversation inside a named J3ScrollArea (label, default "Messages") wrapping a polite live region (role log, aria-live polite, default "Conversation") and a role list whose message wrappers own one role listitem per row (including any selection checkbox, with zero nested listitems on J3MessageBubble). Consecutive messages from the same sender and side on the same day sit 2 px apart with joined corners, while separate groups sit 8 px apart with a tail on the first bubble. Sticky day pills use color.v5.track on a 1 px color.v5.line border; the unread divider marks the first unread message id with hairlines and an Intl.PluralRules count label. Threads up to 200 messages render every row in the DOM; above 200 messages, J3MessageList switches to measured variable-height windowing inside J3ScrollArea (one viewport of overscan above and below) with aria-setsize and aria-posinset on rendered rows, anchored scroll position as heights are measured, and polite live-region announcements restricted to newly appended messages (above 200 messages, browser find-in-page searches only rendered rows). Typing renders three pulsing 5 px dots on color.v5.typing-pill with a 1 px color.v5.line border that stop at 0.8 opacity under reduced motion or a provider with motion reduce. Jump to latest exposes a full accessible name including the unread count and uses a color.v5.latest-count count pill with color.v5.heading text. When a scrollKey already holds a stored or fallback-cached message anchor, mount restores that anchored message and offset across both non-windowed and windowed modes (including remounts that cross the 200-message threshold) rather than jumping to the bottom; otherwise a fresh thread opens at the latest message and stays pinned while late media loads unless the reader scrolls up. Selection follows the provider (forwarded to J3ScrollArea, fallback bubbles and slotted children) and defaults to on for content.

## Focus ring

- Its scroll area's viewport, when the thread scrolls (tabindex 0): J3ScrollArea's ring.
- The Load earlier button (when hasMore is set): J3Button's ring.
- A message selection checkbox (when selection is enabled): 1 px solid v5 focus red, 4 px inside its edge.
- The jump-to-latest button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `messages` | `readonly J3MessageItem[]` | No | — | Conversation entries in time order. |
| `typing` | `string` | No | — | Person composing the next reply. |
| `unread` | `string \| number` | No | — | First unread entry or unread state. |
| `unreadCount` | `number` | No | — | Number of unread messages. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `hasMore` | `boolean` | No | `false` | More records can be requested. |
| `height` | `number` | No | `360` | Maximum viewport height. The 12 px scrollbar gutter is reserved outside the message width. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `multiSelect` | `boolean` | No | `false` | Enable standard multi-select (off by default): hidden checkboxes reveal on pointer hover or keyboard focus, first tick or touch long-press starts selection mode, Shift+click and Shift+Space select ranges, Escape or Done exits, and filtered Select all never keeps hidden rows. |
| `selection` | `boolean` | No | `false` | Alias for multiSelect. Checkboxes stay hidden at rest, reveal on fine-pointer row hover or keyboard focus, and all show once selection mode starts on the first tick or a touch/pen long press. |
| `selected` | `readonly (string \| number)[]` | No | — | Current selection. |
| `scrollKey` | `string` | No | — | Unique key for restoring a scroll position. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `message` | `scope: { message: J3MessageItem; position: J3MessagePosition }` | Replace the built-in bubble of each message. Receives message and position. |
| `empty` | — | Message shown when there are no records. |
| `selectionActions` | `scope: { selected: readonly (string \| number)[]; clear: () => void }` | Provide bulk actions rendered inside the multi-select selection bar. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | `message: J3MessageItem` | Emits the request to retry the operation. |
| `react` | `message: J3MessageItem, reaction: J3MessageReaction` | Fires when the user requests react. |
| `zoom` | `message: J3MessageItem, src: string` | Emits the image or zoom request. |
| `older` | — | Emits the request for earlier messages. |
| `update:selected` | `selected: (string \| number)[]` | Write the new value to selected. |
| `latest` | — | Emits the request to jump to the latest message. |
| `forward` | `message: J3MessageItem` | Fires when the user requests forward. |
| `quote` | `message: J3MessageItem, quote: J3MessageQuote` | Fires when the user requests quote. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-latest-count`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-typing-pill`
- `--v5-motion-progress-slide`
- `--v5-motion-regular`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-reading`
- `--v5-type-mono`

## Related

- [J3ChatRow](https://j3w1.github.io/theme/components/j3chatrow/)
- [J3MessageBubble](https://j3w1.github.io/theme/components/j3messagebubble/)
- [J3Composer](https://j3w1.github.io/theme/components/j3composer/)
