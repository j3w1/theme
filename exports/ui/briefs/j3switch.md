# @j3w1/ui 5.0.0-alpha.0 — J3Switch brief

Theme 4.0.0 · Forms > Choices

Import `J3Switch` from `@j3w1/ui`.

The switch is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of modelValue, except while busy. A disabled switch is skipped.

A button with role switch: aria-checked is true or false and it is named by its label; there is no On or Off word, the switch alone shows its state. loading (v1.38's name, as on J3Button and J3TextField) sets aria-busy and ignores presses until the parent clears it. Inside a J3Field the switch takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 2 px side padding; a 30 x 16 px pill in a 1 px v5 control frame with 2 px padding, the v5 canvas with a 10 px v5 text thumb when off, v5 primary with a v5 bright thumb moved 14 px when on, both over v5.motion-regular; the label 8 px after it in v5 text at 11.5 / 18 px. Busy keeps the state and turns the thumb into a ring, v5 track with a v5 heading top, that turns every v5.motion.busy-turn and stands still under reduced motion (v1.38 draws the ring in a colour with no v5 role). Disabled fades the row to v5.state.disabled-opacity with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 2 px outside the row, never after a mouse press. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3switch.md) · [JSON contract](../contracts/j3switch.json) · [Documentation](https://j3w1.github.io/theme/components/j3switch/)
