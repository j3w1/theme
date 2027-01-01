# @j3w1/ui 5.6.0 — J3FollowUpPicker brief

Theme 5.6.0 · Forms > Pickers and ranges

Import `J3FollowUpPicker` from `@j3w1/ui`.

Tab reaches the follow-up trigger button and the inline clear × button when a follow-up is chosen. Enter or Space opens the J3Popover panel on the quick choices list. Inside the quick choices listbox, ArrowDown, ArrowUp, Home and End move between enabled choices and Enter or Space picks one and closes the panel. Activating "Pick date and time" (or "Pick date" in dateOnly mode) switches the same panel to the Monday-first calendar and J3TimePicker; Arrow keys, Home, End, PageUp and PageDown navigate days, Tab reaches Back, month buttons, the time picker and Set, and Escape closes the popover and returns focus to the trigger. Disabled controls are skipped; readonly keeps the trigger focusable while blocking opening and clearing.

Displays the chosen follow-up in plain words (such as "Tomorrow 09:00, Fri 2 Jan") or the placeholder when empty. Overdue values show an explicit "Overdue" badge with a warning icon alongside the active border and expose "Overdue" in the trigger's accessible name, never relying on colour alone. Quick choices show each choice's exact day and time, hide or disable past choices via pastChoices, and enforce min, max and disabledDays. Inside a J3Field, the trigger inherits field id, labelId, description, invalid, required and disabled state while isolating the nested J3TimePicker so ids and labels never duplicate. Hidden form inputs submit the named value (and optional dateName/timeName) when not disabled. Before mount without a deterministic now or timeZone, server rendering formats the full date with year so SSR and hydration match in any year and zone. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3followuppicker.md) · [JSON contract](../contracts/j3followuppicker.json) · [Documentation](https://j3w1.github.io/theme/components/j3followuppicker/)
