# @j3w1/ui 5.0.0-alpha.0 — J3Select brief

Theme 5.0.0-alpha.0 · Forms > Choices

Import `J3Select` from `@j3w1/ui`.

Tab reaches the trigger. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. In a list without search, type-ahead moves focus by prefix without choosing. Repeat an initial to cycle through matches. Enter chooses the focused option. In a list without search, Space also chooses it. In a searchable list, printable keys, Space included, move to the filter and edit it. Down moves from the filter to the first enabled match. Enter chooses the focused option or the first enabled match from the filter. With no enabled match, Enter in the filter leaves the form unsubmitted. Choosing or pressing Escape returns focus to the trigger.

Use label or place the select in a J3Field. The trigger names the current choice and exposes aria-expanded and aria-controls for the open listbox or empty status. One enabled option takes Tab focus. Every option has a 16 px leading slot. The chosen option has aria-selected and a check. Only divider entries separate groups. Options can be strings, numbers or objects. For objects, supply a unique value, id or key and a label, title or name. You can omit the key when the display text is a valid model value. The model receives the key before select emits the original item. Bind v-model:open to control the popup. A custom trigger gets open and toggle and must provide its own accessible name and expanded state. The option slot gets option, selected, query and highlight. Hover brightens the trigger border and leaves the fill unchanged. The default trigger has a 2 px outside focus offset and options draw the ring 1 px inside. Disabled controls fade to 38%. Errors appear below the trigger and describe it. On phones the popover opens a bottom sheet with search for five or more options. Set searchable to show the filter for any list. The trigger and rows stay 24 px tall.

[Example and API](../components/j3select.md) · [JSON contract](../contracts/j3select.json) · [Documentation](https://j3w1.github.io/theme/components/j3select/)
