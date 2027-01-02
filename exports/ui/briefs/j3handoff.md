# @j3w1/ui 5.8.1 — J3Handoff brief

Theme 5.8.1 · Charts > Flows and pipelines

Import `J3Handoff` from `@j3w1/ui`.

Tab moves from the View as table toggle button (J3Button focus ring) to the active stage or curved handoff connector inside the relay track (roving tabindex 0). ArrowRight, ArrowDown, ArrowLeft, ArrowUp, Home and End move focus across stages and connectors in relay order; Enter and Space select the focused stage or handoff and emit update:modelValue and select. On keyboard focus, stage buttons draw a 1 px solid v5 focus ring 2 px outside their edge and curved connector buttons draw a 1 px solid v5 focus ring 1 px inside, never after a mouse press.

Renders a named section showing ordered agent stages joined by curved SVG Bezier connectors (horizontal S-curves on wide viewports, vertical S-curves below 640 px with zero horizontal overflow) and per-handoff detail cards listing passed, dropped and flagged items. Dropped and flagged items never rely on colour alone: each carries a distinct glyph (✓ passed, ✕ dropped, ▲ flagged), an uppercase text tag, dedicated section grouping, and distinct quiet neutral border/text styling on true-black surfaces (dashed border and strike-through for dropped, dotted border for flagged, dashed curved connector when items were dropped, with no coloured frames or one-sided coloured lines). Missing or empty optional values render explicitly as "Not recorded" (or notRecordedLabel) and nothing is invented. A View as table toggle switches to semantic stages and handoff-items tables with captions and column scopes, and an aria-live polite status region announces selection and view changes. Live connector pulses stop completely under prefers-reduced-motion: reduce. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3handoff.md) · [JSON contract](../contracts/j3handoff.json) · [Documentation](https://j3w1.github.io/theme/components/j3handoff/)
