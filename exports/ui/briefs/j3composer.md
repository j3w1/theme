# @j3w1/ui 5.1.0 — J3Composer brief

Theme 5.1.0 · Messaging > Conversations

Import `J3Composer` from `@j3w1/ui`.

Tab visits the enabled controls in source order: emoji button (J3Button's ring), message textarea (whose 1 px pill border turns v5 active red on any focus with no outer outline), any actions slot controls, attach button (J3Button's ring), camera button while empty (J3Button's ring), and the round primary record or send button (1 px solid v5 focus ring 1 px outside its edge). Pressing Enter sends a non-empty draft on every device including phones unless IME composition is active or Shift is held; Shift+Enter inserts a newline. Every edit emits update:modelValue at once; v-model.trim is supported and v-model.lazy has no effect. The caller clears modelValue after accepting the draft. If the caller declines it, edit the retained draft before retrying. Repeated Enter and the Enter key confirming IME text do not submit.

Pill reply composer (40 px minimum height, 20 px pill radius, 1 px color.v5.line border on color.v5.track) pairing bottom-anchored 32 px icon actions (emoji, attach, and camera while empty) with a multi-line textarea (14 px lead size, 20 px line height, 38 px minimum height, enterkeyhint="send") inside a named J3ScrollArea whose viewport caps auto-growth at 170 px (calc(9 * 18px + 8px)) before scrolling under the themed bar without a native scrollbar. Beside the pill sits a 40 x 40 px round primary button with a 20 px icon that switches between Record voice message (when voice is enabled and draft is empty) and Send (when typing or voice is disabled, disabled while empty), or shows a busy arc with aria-busy while loading (making the textarea read-only). Optional state renders a status caption above the row (draft, Agent-proposed draft in color.v5.violet, Approved in color.v5.green, On hold in color.v5.gold). Emits attach without a built-in attachment preview interface. Supports v-model.trim and exposes focus(). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3composer.md) · [JSON contract](../contracts/j3composer.json) · [Documentation](https://j3w1.github.io/theme/components/j3composer/)
