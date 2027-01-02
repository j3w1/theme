# @j3w1/ui 5.8.1 — J3ChatRow

Theme 5.8.1 · Messaging > Conversations

[Documentation](https://j3w1.github.io/theme/components/j3chatrow/)

Show the sender, latest message and unread count in a conversation list.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Avatar, J3ChatRow } from "@j3w1/ui";

const active = ref(false);
const unread = ref(true);

function openChat(): void {
  active.value = true;
  unread.value = false;
}
</script>

<template>
  <J3ChatRow title="Lin" detail="请确认标签的数量。" time="09:11" :count="2" :unread="unread" :active="active" interactive @select="openChat">
    <template #leading><J3Avatar name="Li" /></template>
  </J3ChatRow>
</template>
```

## Usage

Unread weight and selected background communicate different states. Keep the count readable alongside the time.

### Do and don't

- Do: Use the latest message as the preview.
- Don't: Keep retry available when a send fails.

### On phones

Swipe to reveal available actions or tap the visible menu beside the conversation.

### Anatomy

1. **Avatar** and name identify the conversation.
2. **Preview** shows the sender’s words in Inter.
3. **Time** and unread count align at the trailing edge.

## States

- Unread · count · pinned
- Read · own message ✓✓
- Muted group · sender · media
- Typing
- Selected
- Archived row
- Disabled (38%)

## Keyboard

The full row is one native button or safe link tab stop (1 px solid v5 focus ring 3 px inside its edge); Enter or Space activates a button row and emits activate and select, while disabled rows are inert and skipped. On fine pointers, controls in the actions slot stay inline in source order; on coarse pointers, a visible mobile actions toggle button (J3Button's ring) or a left/right swipe reveals or collapses the actions slot.

## Accessibility

Combines the rendered name and preview, including custom slots, sender or media fallback, typing state, unread count (via Intl.PluralRules), time, muted and pinned marks into one accessible name on the row control without native title attributes; an own message's delivery word stands before the message, and the trailing value and state word start the status part, unless a trailing slot replaces them; truncated previews and muted/pinned marks use J3Tooltip. Renders a 40 px circular avatar (image or up to two initials tinted by senderColour), bold name (13 px reading size, 1.42857 line-height), top-right timestamp (color.v5.accent bold when unread), Inter sans preview line with optional own-message delivery ticks (Sent, Delivered, Read in color.v5.green), sender prefix, media glyph/label, or three pulsing typing dots on color.v5.typing-pill that pause at 0.8 opacity under reduced motion, and trailing marks in fixed order (value, J3Status, muted, pinned, count pill up to 99+ or unread dot). Selected rows set aria-current="true" and use color.v5.selected; archived rows render the compact 48 px header layout with chat count; disabled rows apply v5.state.disabled-opacity, aria-disabled, and inert, omitting href and hover lift. Safe URLs are validated through row-url linkAttrs (unsafe schemes render a button). Query highlighting uses inline mark.j3-match across accents and case. Selection follows the provider and defaults to on for content.

## Focus ring

- The conversation row hit button or link: 1 px solid v5 focus red, 3 px inside its edge.
- The mobile actions toggle (coarse pointer, when actions slot is set): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `query` | `string` | No | — | Text used to filter or highlight matches. |
| `name` | `string` | No | — | Name of the conversation or contact. |
| `title` | `string` | No | — | Fallback name when name is absent. |
| `avatar` | `string` | No | — | Profile image or avatar placeholder. |
| `time` | `string` | No | — | Short time displayed at the end of the row. |
| `preview` | `string` | No | — | First line of the latest message. |
| `detail` | `string` | No | — | Fallback preview when preview is absent. |
| `meta` | `string` | No | — | Supporting information for the entry. |
| `sender` | `string` | No | — | Name of the person who sent the message. |
| `media` | `"photo" \| "video" \| "sticker" \| "voice" \| "document" \| "link"` | No | — | Type of attachment shown in the preview. |
| `own` | `boolean` | No | `false` | The latest message came from the current user. |
| `delivery` | `"sending" \| "sent" \| "delivered" \| "read"` | No | — | Delivery state of the latest outgoing message. |
| `unread` | `boolean` | No | `false` | First unread entry or unread state. |
| `count` | `number` | No | — | Number of associated items. |
| `muted` | `boolean` | No | `false` | Show the conversation as muted. |
| `pinned` | `boolean` | No | `false` | Pin the item for quick access. |
| `typing` | `boolean` | No | `false` | Person composing the next reply. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `active` | `boolean` | No | `false` | Current item or active state. |
| `href` | `string` | No | — | Make the row a link. Nested controls remain separate. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `archived` | `boolean` | No | `false` | Show the archive shortcut and count. |
| `value` | `string \| number` | No | — | Current value to display. |
| `state` | `"online" \| "away" \| "busy" \| "offline" \| "working" \| "review" \| "ok" \| "success" \| "failed" \| "error" \| "waiting" \| "blocked" \| "idle" \| "queued" \| "unknown" \| "absent" \| "warning" \| "warn" \| "fail" \| "down" \| "info"` | No | — | Current interaction or workflow state. |
| `interactive` | `boolean` | No | `false` | Enable selection and keyboard interaction. |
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
| `select` | — | Emits the chosen entry. |
| `activate` | — | Make the full row a single keyboard action. A disabled row cannot activate. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-typing-pill`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-progress-slide`
- `--v5-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-reading`
- `--v5-type-font-sans`
- `--v5-type-mono`

## Related

- [J3MessageList](https://j3w1.github.io/theme/components/j3messagelist/)
- [J3MessageBubble](https://j3w1.github.io/theme/components/j3messagebubble/)
- [J3Composer](https://j3w1.github.io/theme/components/j3composer/)
