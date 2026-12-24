# @j3w1/ui 5.0.0-alpha.0 — J3IconButton brief

Theme 5.0.0-alpha.0 · Actions > Buttons

Import `J3IconButton` from `@j3w1/ui`.

Tab to the button. Enter activates it on press and Space on release. A disabled button is skipped. A busy (loading) button keeps its tab stop and its focus, but Enter, Space and clicks do nothing. The ring is J3Button's and shows on keyboard focus only, never after a mouse press: 1 px solid v5 focus red 2 px outside (1 px outside a primary one).

A native button with no visible text, named by label (its aria-label): name the action, as "Refresh" or "Close". label is required, and development builds warn when it is blank and no aria-labelledby names the button. It is a J3Button with an icon and no default slot, so its look is J3Button's, measured on v1.38's j3iconbutton page in Chromium: an 18 px icon in a 32 px square with no fill or frame on the default tertiary level (v1.38's ghost), a v5 text label colour and the icon in the v5 icon colour; secondary adds the black fill and the 1 px v5 line frame, danger the v5 active frame and danger colour, primary is 36 px with a 20 px icon. Under a hovering pointer and while pressed it lifts to the v5 hover fill (#0d0707). Beside other controls it takes J3Button's row look: the icon in the v5 text colour, heading on hover, keyboard focus and when pressed or toggled. aria-pressed (passed through to the button) makes a toggle: pressed, it keeps the v5 hover lift with a heading icon, and a standalone tertiary one under the pointer shows its rose label again, as v1.38. disabled uses the native disabled state and aria-disabled: 38 % opacity, a 1 px v5 disabled border, no fill, unchanged under the pointer. loading sets aria-busy and aria-disabled, hides the icon in place and turns J3Button's 12 px arc. No tooltip of its own (v1.38 has none): wrap it in a J3Tooltip to show its name. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3iconbutton.md) · [JSON contract](../contracts/j3iconbutton.json) · [Documentation](https://j3w1.github.io/theme/components/j3iconbutton/)
