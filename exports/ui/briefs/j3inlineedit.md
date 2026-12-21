# @j3w1/ui 5.0.0-alpha.0 — J3InlineEdit brief

Theme 5.0.0-alpha.0 · Forms > Text entry

Import `J3InlineEdit` from `@j3w1/ui`.

In read mode, Tab reaches the edit trigger button and Enter or Space opens edit mode, focusing the input. In edit mode, Tab moves from the input to Save and Cancel; blurring the input keeps edit mode open so Save and Cancel stay reachable. Enter commits a valid change and returns focus to the trigger; Escape discards the draft, emits cancel and returns focus to the trigger. Invalid drafts (empty when required, or exceeding maxLength) stay in edit mode on Enter and disable Save. Composition events are ignored.

Inside a J3Field the control takes the field's id, description, invalid, required and disabled state in both read and edit modes and drops its own edit-mode label. Alone, label names the edit input; optional origin renders a J3Chip wrapped in a J3Tooltip showing the full origin text. Read mode renders a 24 px tertiary J3Button with an edit icon (subtle v5 line border on hover, 38% fade when disabled or read-only). Edit mode composes J3TextField with primary Save and secondary Cancel J3Buttons on a 24 px grid row with 8 px gaps, wrapping Save and Cancel below the input below 380 px. Bind v-model:editing to control edit mode externally. Selection defaults to on for content.

[Example and API](../components/j3inlineedit.md) · [JSON contract](../contracts/j3inlineedit.json) · [Documentation](https://j3w1.github.io/theme/components/j3inlineedit/)
