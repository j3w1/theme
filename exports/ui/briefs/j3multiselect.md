# @j3w1/ui 5.0.0-alpha.0 — J3Multiselect brief

Theme 5.0.0-alpha.0 · Forms > Choices

Import `J3Multiselect` from `@j3w1/ui`.

Tab reaches the trigger and the remove buttons. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. Enter and Space toggle the focused row and leave the list open. Without search, type-ahead moves focus by prefix. Repeat an initial to cycle through matches. With search, other printable keys move from a focused option to the filter and edit it. In the filter, Down focuses the first enabled match and Enter toggles it. Escape returns focus to the trigger. In the filter of the phone sheet, Escape clears typed text first, and with the filter empty it closes the list.

Use label or a J3Field. Bind v-model to an array of keys. Each option is a string, number or object with a unique value, id or key and a label, title or name. Text is the fallback key. The trigger announces the selected count and exposes aria-expanded and aria-controls. The listbox has aria-multiselectable and each option exposes aria-selected and a 16 px checkbox. Only divider entries separate groups. A toggle emits the new array before select emits the original option. Each J3Chip removes one value. Clear removes all values, including hidden matches. Neither action emits select. Set searchable for a filter and Clear. On phones the bottom sheet adds search for five or more options. Rows remain 24 px tall. Hover brightens the field border and leaves the fill unchanged. Disabled controls fade to 38%, or in forced colours use GrayText without fading while no option is chosen. Bind v-model:open for a controlled list. A trigger slot receives open and toggle and supplies its own accessible name and state. The option slot receives option, selected, query and highlight.

[Example and API](../components/j3multiselect.md) · [JSON contract](../contracts/j3multiselect.json) · [Documentation](https://j3w1.github.io/theme/components/j3multiselect/)
