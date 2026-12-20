# @j3w1/ui 5.0.0-alpha.0 — J3MessageList brief

Theme 5.0.0-alpha.0 · Messaging > Conversations

Import `J3MessageList` from `@j3w1/ui`.

The thread scrolls inside J3ScrollArea: when messages overflow, its viewport is one tab stop with arrow, Page Up, Page Down, Home, End and Space scrolling. When hasMore is set, Load earlier is a J3Button tab stop; when selection is enabled, each message adds a J3Checkbox tab stop; when scrolled up or unreadCount is positive, the jump-to-latest button is one tab stop (1 px solid v5 focus ring 2 px outside its edge). Interactive parts inside each J3MessageBubble keep their own tab stops in source order.

Renders a chronological conversation inside a named J3ScrollArea (label, default "Messages") wrapping a polite live region (role log, aria-live polite, default "Conversation") and a role list of grouped bubbles. Consecutive messages from the same sender and side on the same day sit 2 px apart with joined corners, while separate groups sit 8 px apart with a tail on the first bubble. Sticky day pills use color.v5.track on a 1 px color.v5.line border; the unread divider marks the first unread message id with hairlines and an Intl.PluralRules count label. Typing renders three pulsing 5 px dots on color.v5.typing-pill (D-070) with a 1 px color.v5.line border that stop at 0.8 opacity under reduced motion or a provider with motion reduce. Jump to latest exposes a full accessible name including the unread count and uses a color.v5.latest-count (D-071) count pill with color.v5.heading text. When a scrollKey already holds a stored position, mount leaves restoration to J3ScrollArea rather than jumping to the bottom; otherwise a fresh thread opens at the latest message and stays pinned while late media loads unless the reader scrolls up. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3messagelist.md) · [JSON contract](../contracts/j3messagelist.json) · [Documentation](https://j3w1.github.io/theme/components/j3messagelist/)
