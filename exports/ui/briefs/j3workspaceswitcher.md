# @j3w1/ui 5.0.0-alpha.0 — J3WorkspaceSwitcher brief

Theme 5.0.0-alpha.0 · Navigation > App shell

Import `J3WorkspaceSwitcher` from `@j3w1/ui`.

Tab reaches the trigger. Up, Down, Enter or Space opens the list on the current workspace. Arrow keys wrap through enabled workspaces, Home and End jump to the first and last, and type-ahead moves focus by prefix; none of them switch. Enter or Space switches to the focused workspace. Escape closes the list and changes nothing. Switching or pressing Escape returns focus to the trigger. In the searchable phone sheet, printable keys move to the filter, Down moves from it to the first enabled match, and Enter switches to that match.

A J3Select whose options are the workspaces, so its roles, look and list are J3Select's: a button with aria-haspopup listbox and aria-expanded, and options with aria-selected and a check on the current one. label ("Workspace" when unset) shows above the trigger, names the list, and names the trigger together with the current workspace, which stays visible while the list is open. The selected key belongs to the parent: switching emits update:modelValue with the key, then select with the original item for routing, and the trigger changes only when modelValue does. Items are strings, numbers or objects with a unique value, id or key and a label, title or name; an item can be disabled. On coarse pointers the list opens as a bottom sheet, with a filter for five or more items. In a J3AppBar narrower than full the label is for screen readers only, and at the dense steps the trigger is 44 to 72 px wide; a cut workspace name stays whole in the trigger's name. In forced colours the check and bold weight mark the current workspace, focus rings use Highlight and disabled controls use GrayText without fading. The option slot gets option, selected, query and highlight. Class and style go to the root and every other attribute to the trigger. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3workspaceswitcher.md) · [JSON contract](../contracts/j3workspaceswitcher.json) · [Documentation](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
