# @j3w1/ui 5.0.0-alpha.0 — J3TagInput brief

Theme 5.0.0-alpha.0 · Forms > Text entry

Import `J3TagInput` from `@j3w1/ui`.

Tab moves through each removable tag's Remove button and then to the typing input; disabled and read-only fields hide remove buttons, and a disabled input is skipped. Enter or comma adds the trimmed draft (or the highlighted suggestion) when unique, clearing the draft. Backspace on an empty draft removes the last tag. When suggestions are provided, Arrow Down and Arrow Up open and cycle the listbox while keeping focus in the input, Enter picks the highlighted suggestion, and Escape closes the popup without clearing the draft. Composition events are ignored.

Inside a J3Field the field's label names the input through its for and id, its help or error line describes it, and its invalid, required and disabled states reach the control while J3TagInput drops its own label. Alone, label names it; without a label, aria-label or aria-labelledby, development builds warn. Each tag renders as a J3Chip whose remove button is named Remove followed by the tag text and draws its 1 px solid v5 focus ring at 0 px offset on keyboard focus. When suggestions are supplied, the input acts as a combobox with aria-autocomplete list, aria-expanded, aria-controls and aria-activedescendant pointing to the active option in the attached Tag suggestions listbox. The box follows v1.38's field look: a 1 px v5 edge frame on v5 canvas with 2 by 6 px padding, 4 px row gap and 8 px column gap, turning v5 active red on focus or invalid with no outline; disabled dims the box to 38% with cursor not-allowed and hides remove buttons; read-only mutes input text and prevents edits. Errors appear under the box in v5 danger with role alert. Selection defaults to on for content.

[Example and API](../components/j3taginput.md) · [JSON contract](../contracts/j3taginput.json) · [Documentation](https://j3w1.github.io/theme/components/j3taginput/)
