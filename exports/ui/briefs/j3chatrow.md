# @j3w1/ui 5.0.0-alpha.0 — J3ChatRow brief

Theme 5.0.0-alpha.0 · Messaging > Conversations

Import `J3ChatRow` from `@j3w1/ui`.

The full row is one native button or safe link tab stop (1 px solid v5 focus ring 3 px inside its edge); Enter or Space activates a button row and emits activate and select, while disabled rows are inert and skipped. On fine pointers, controls in the actions slot stay inline in source order; on coarse pointers, a visible mobile actions toggle button (J3Button's ring) or a left/right swipe reveals or collapses the actions slot.

Combines the rendered name and preview, including custom slots, sender or media fallback, typing state, unread count (via Intl.PluralRules), time, muted and pinned marks into one accessible name on the row control without native title attributes; an own message's delivery word stands before the message, and the trailing value and state word start the status part, unless a trailing slot replaces them; truncated previews and muted/pinned marks use J3Tooltip. Renders a 40 px circular avatar (image or up to two initials tinted by senderColour), bold name (13 px reading size, 1.42857 line-height), top-right timestamp (color.v5.accent bold when unread), Inter sans preview line with optional own-message delivery ticks (Sent, Delivered, Read in color.v5.green), sender prefix, media glyph/label, or three pulsing typing dots on color.v5.typing-pill that pause at 0.8 opacity under reduced motion, and trailing marks in fixed order (value, J3Status, muted, pinned, count pill up to 99+ or unread dot). Selected rows set aria-current="true" and use color.v5.selected; archived rows render the compact 48 px header layout with chat count; disabled rows apply v5.state.disabled-opacity, aria-disabled, and inert, omitting href and hover lift. Safe URLs are validated through row-url linkAttrs (unsafe schemes render a button). Query highlighting uses inline mark.j3-match across accents and case. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3chatrow.md) · [JSON contract](../contracts/j3chatrow.json) · [Documentation](https://j3w1.github.io/theme/components/j3chatrow/)
