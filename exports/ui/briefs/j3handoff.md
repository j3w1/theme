# @j3w1/ui 5.8.1 — J3Handoff brief

Theme 5.8.1 · Charts > Flows and pipelines

Import `J3Handoff` from `@j3w1/ui`.

Tab moves from the View as table toggle button (J3Button focus ring) to the active stage or curved handoff connector inside the relay track (roving tabindex 0). ArrowRight, ArrowDown, ArrowLeft, ArrowUp, Home and End move focus across stages and connectors in relay order; Enter and Space select the focused stage or handoff and emit update:modelValue and select. On keyboard focus, stage buttons draw a 1 px solid v5 focus ring 2 px outside their edge and curved connector buttons draw a 1 px solid v5 focus ring 1 px inside, never after a mouse press.

Renders a named section on true-black surfaces with quiet divider frames (rgb(42, 26, 26)) showing ordered agent stages joined by curved SVG Bezier connectors (horizontal S-curves on wide viewports with equal-height top-aligned sibling cards, vertical S-curves below 640 px with compact content-sized cards and zero horizontal overflow) and per-handoff detail cards. Dropped and flagged items never rely on colour alone: each sits under its own group heading and carries a distinct glyph with an accessible name (✓ Passed, ✕ Dropped, ▲ Flagged) plus distinct quiet neutral borders and strike-through for dropped items (dashed border, dashed connector) and dotted border for flagged items, with no coloured frames or one-sided coloured lines. Only one item is selected at a time (white text on soft tint). Missing values where they matter render explicitly as "Not recorded" (or notRecordedLabel), leaving empty optional fields out. A View as table toggle switches to semantic true-black stages and handoff-items tables separated by quiet hairlines with explicit outcome words, captions and column scopes; an aria-live polite status region announces selection and view changes. Live connector pulses stop completely under prefers-reduced-motion: reduce and J3Provider motion="reduce". Selection follows the provider and defaults to on for content.

[Example and API](../components/j3handoff.md) · [JSON contract](../contracts/j3handoff.json) · [Documentation](https://j3w1.github.io/theme/components/j3handoff/)
