# @j3w1/ui 5.0.0-alpha.0 — J3FileInput brief

Theme 4.0.0 · Forms > Pickers and ranges

Import `J3FileInput` from `@j3w1/ui`.

Tab reaches the visually hidden native file input. Enter or Space opens the chooser. Its keyboard ring appears on Browse or, in compact mode, Choose file. Tab also reaches a shortened name to show the full name and each Remove button. Disabled controls are skipped. Paste files while the picker has focus.

Give the input a label or place it alone in a J3Field for its label, description, error, required and disabled states. Picks, drops and pastes replace the selection or append with multiple. The model starts empty and holds native File objects, each optionally carrying progress, done and error. File progress overrides the progress array. Each rejected file emits reject and has an alert naming the format, size or count limit. Remove emits the removed file. Compact shows the first file and clears the selection on removal. The v1.38 card measures up to 448 px wide with 12 px padding and gaps, a 1 px line frame on canvas, a 32 px rose icon, a bold 13/16 px heading and an 11/16 px hint. Dragging changes the border to v5 structure and raises the active red icon 2 px unless motion is reduced. Disabled fades the control to 38%.

[Example and API](../components/j3fileinput.md) · [JSON contract](../contracts/j3fileinput.json) · [Documentation](https://j3w1.github.io/theme/components/j3fileinput/)
