# @j3w1/ui 5.0.0-alpha.0 — J3Checkbox brief

Theme 4.0.0 · Forms > Choices

Import `J3Checkbox` from `@j3w1/ui`.

The checkbox is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of modelValue; a mixed box becomes checked when the parent sets modelValue true and clears indeterminate. A disabled checkbox is skipped. A readonly checkbox stays a tab stop and ignores the keys.

A button with role checkbox: aria-checked is true, false or mixed (indeterminate), named by its label or default slot. error adds a × line under the row, announced (role alert), that describes the box, and sets aria-invalid; its × is hidden. readonly sets aria-readonly and required sets aria-required. Inside a J3Field the box takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 4 px right padding, a 16 px square box in a 1 px v5 control frame on the v5 canvas, 8 px before the label in v5 text at 12 / 18 px; checked and mixed fill the box v5 primary with a 2 px v5 bright tick or bar in a 14 px mark that grows in over v5.motion-fast; invalid turns the label v5 danger and the box v5 active on the v5 track fill with a 2 px v5 active halo at 25 %, which pulses once to 4 px v5 accent at 40 % over v5.motion-slow as the state appears (the submit pulse) and never under reduced motion; the error line in v5 danger at 11.5 / 18 px, 4 px under the row. Disabled fades the row to v5.state.disabled-opacity with a v5 disabled-border frame and no fill, with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 1 px around the whole row, never after a mouse press. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3checkbox.md) · [JSON contract](../contracts/j3checkbox.json) · [Documentation](https://j3w1.github.io/theme/components/j3checkbox/)
