# @j3w1/ui 5.0.0-alpha.0 — J3PnLCalendar brief

Theme 5.0.0-alpha.0 · Finance > Planning

Import `J3PnLCalendar` from `@j3w1/ui`.

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and the interactive calendar heat-map slider (role slider, 1 px solid v5 focus ring 2 px outside its edge). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move across trading days updating the tooltip and aria-valuetext; Enter or Space selects the active day, emits select, and updates the status detail bar below the grid.

Displays a framed monthly P&L heat map with a baseline-aligned Month net J3Money header, a 7-column Sun–Sat grid respecting startOffset, and a View as table toggle backed by J3Table. Gain days mix color.v5.money-in into color.v5.canvas, loss days mix color.v5.money-out into color.v5.canvas (capped at 33 % so loss text retains >= 4.5:1 AA contrast on any dataset), and zero-activity days stay on color.v5.track; selecting a day reveals a polite status detail row over a color.v5.hairline divider. Under privacy mode (J3_PRIVACY_KEY or usePrivacyMode), month net, cell value labels, slider aria-valuetext, tooltip readouts, table cells, and selected-day details mask amounts in both DOM and SSR. Loading renders a two-line J3Skeleton with aria-busy; empty days render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3pnlcalendar.md) · [JSON contract](../contracts/j3pnlcalendar.json) · [Documentation](https://j3w1.github.io/theme/components/j3pnlcalendar/)
