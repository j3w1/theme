# @j3w1/ui 5.0.0-alpha.0 — J3PnLCalendar brief

Theme 5.0.0-alpha.0 · Finance > Planning

Import `J3PnLCalendar` from `@j3w1/ui`.

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and the interactive calendar heat-map slider (role slider, 1 px solid v5 focus ring 2 px outside its edge). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move across trading days updating the tooltip and aria-valuetext; Enter or Space selects the active day, emits select, and updates the status detail bar below the grid.

Displays a framed monthly P&L heat map with a baseline-aligned Month net J3Money header, a 7-column Sun–Sat grid respecting startOffset, and a View as table toggle backed by J3Table. Gain days mix color.v5.money-in into color.v5.canvas, loss days mix color.v5.money-out into color.v5.canvas (capped at 32 % per A150 and decision 193 so loss text retains at least 4.5:1 AA contrast at the peak), and zero-activity days stay on color.v5.track; selecting a day reveals a polite status detail row over a color.v5.hairline divider. Each calendar uses one currency (A150): mismatched days keep their own units and the month net displays an em dash named Mixed currencies with one development warning. Missing days leave blank slots, and only observed days can be selected. Browser privacy hides amounts from the calendar and its accessible labels, with the shared first-paint guard covering the clear slider before hydration. Provide a request-scoped J3_PRIVACY_KEY set to true to omit clear financial values from HTTP markup and use the same value for hydration. Loading renders a two-line J3Skeleton with aria-busy; empty days render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3pnlcalendar.md) · [JSON contract](../contracts/j3pnlcalendar.json) · [Documentation](https://j3w1.github.io/theme/components/j3pnlcalendar/)
