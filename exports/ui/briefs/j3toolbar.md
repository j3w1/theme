# @j3w1/ui 5.0.0-alpha.0 — J3Toolbar brief

Theme 5.0.0-alpha.0 · Navigation > In the page

Import `J3Toolbar` from `@j3w1/ui`.

The toolbar is one tab stop: the focused, active, or first enabled tool button. ArrowRight / ArrowDown and ArrowLeft / ArrowUp move focus through enabled buttons with wrapping, skipping disabled tools, without changing selection; Home and End jump to the first and last enabled tool. Enter and Space activate the focused button unless disabled or busy (loading). Tab leaves the toolbar.

Renders role="toolbar" (named by label or aria-label / aria-labelledby) framing native J3Button tools inside a 1 px v5 tool-frame (D-075) border, switching to 1 px v5 structure with faded 1 px vertical seams between adjacent toggle items (aria-pressed). Unselected toggle items draw v5 muted ink (lifting to v5 bright on v5 selected on hover); pressed items draw bold v5 heading ink on v5 select (v5 on-hover / v5 on-press, D-062). Disabled items fade to 38 % with cursor not-allowed and cannot be reached or activated. Busy items (loading=true) set aria-busy="true" and aria-disabled="true", turn J3Button's 12 px arc while keeping their label width (0 px horizontal shift), and block activation while busy. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the button, never after a mouse press; under forced colours, focus rings use Highlight, and pressed buttons use a Highlight fill with HighlightText ink and a HighlightText ring. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3toolbar.md) · [JSON contract](../contracts/j3toolbar.json) · [Documentation](https://j3w1.github.io/theme/components/j3toolbar/)
