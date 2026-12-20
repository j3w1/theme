# @j3w1/ui 5.0.0-alpha.0 — J3ToggleButton brief

Theme 5.0.0-alpha.0 · Actions > Buttons

Import `J3ToggleButton` from `@j3w1/ui`.

Tab focuses the toggle. Enter toggles on press and Space on release. Disabled toggles are skipped. Loading keeps focus and blocks activation. Keyboard focus draws a 1 px solid ring 1 px outside the toggle or 3 px inside a group. A mouse press leaves no ring.

Bind v-model to a boolean. The native button exposes aria-pressed and emits update:modelValue before click. Keep the name stable. The default slot replaces label. Give an icon-only toggle an aria-label. J3Button supplies the icon, size, loading arc and levels. The default secondary toggle is 24 px tall with 8 px sides and an 11.5 px label. Off uses a rose label on black with a line frame and the selected fill on hover and mouse press. On uses a bold heading label and a select fill and frame that darken on press. Disabled content stays at 38% under the pointer. Loading sets aria-busy and aria-disabled. Announce the busy action in a polite status region mounted outside the button before loading starts. Under forced colours a pressed toggle uses Highlight and HighlightText when enabled and GrayText and Canvas when disabled. If a slotted child changes its own text, the group may reserve the old bold width until the toggle updates (#306, slotted text updates). Selection follows the provider and defaults to off.

[Example and API](../components/j3togglebutton.md) · [JSON contract](../contracts/j3togglebutton.json) · [Documentation](https://j3w1.github.io/theme/components/j3togglebutton/)
