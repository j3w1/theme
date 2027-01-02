# @j3w1/ui 5.8.1 — J3FlameGraph brief

Theme 5.8.1 · Charts > Schedules

Import `J3FlameGraph` from `@j3w1/ui`.

Tab reaches the View as table toggle button, the Reset zoom button when zoomed, the active flame-graph bar (roving tabindex with a 1 px solid v5 focus ring offset 2 px outward), and any unrecorded-timing step rows. ArrowLeft and ArrowRight move between visible spans; ArrowUp moves to the parent span or row above; ArrowDown moves to the first child span or row below; Home and End jump to the first and last visible spans; Enter and Space zoom into the active timed span and emit select and zoom; Escape resets zoom. Switching to View as table replaces the flame graph with an accessible J3Table.

Plots recorded run steps across alternating depth lanes on a true-black canvas with approved status tones, uniform quiet frames (no coloured side lines), a time axis ruler, a polite aria-live readout, and a View as table toggle exposing every step in J3Table. Steps whose start, end or duration are missing are listed separately as Not recorded and never invented. Reduced motion disables zoom and hover transitions and stills the working status indicator. Under forced colours, bars, zoomed state and focus rings remain distinct in system colours. Loading delegates to J3Skeleton, error delegates to J3ErrorState with Retry forwarding retry, and empty datasets delegate to J3EmptyState. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3flamegraph.md) · [JSON contract](../contracts/j3flamegraph.json) · [Documentation](https://j3w1.github.io/theme/components/j3flamegraph/)
