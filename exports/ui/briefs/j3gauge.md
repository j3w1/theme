# @j3w1/ui 5.8.1 — J3Gauge brief

Theme 5.8.1 · Charts > Status

Import `J3Gauge` from `@j3w1/ui`.

The gauge adds no tab stop. It renders read-only meter rows with role meter.

Displays one or more aligned usage meters in a three-column grid (label and optional caption, 6 px pill bar on v5 track with a 2 px near-white v5 heading limit marker edged in 1 px v5 canvas, and right-aligned tabular reading) that stacks the bar below the label and reading on narrow containers (440 px container or 520 px viewport). Each bar exposes role meter with aria-valuemin 0, aria-valuemax, aria-valuenow clamped to the valid range, aria-label and descriptive aria-valuetext naming usage and expected pace. Ahead-of-pace readings display a polite status banner (role status) with a gold ⚠ glyph and paceWarning text (default "Ahead of expected pace"), and 100 % readings switch the fill to v5 danger and highlight the caption and reading on v5 red-solid with v5 status-danger ink paired with a hidden ✕ prefix so status never relies on colour alone. An optional tone (ok, warn or danger) on the gauge or per item colours the fill and reading with existing v5 status tokens (green, gold or danger, with danger highlighting the caption and reading on v5 red-solid with v5 status-danger ink), pairs it with a matching hidden glyph (✓, ⚠ or ✕), and appends the spoken state (good, warning or danger) to aria-valuetext while leaving the default look unchanged when omitted. Pass items to stack aligned meters, and forecast or marker to place the limit line with an optional markerLabel clamped inside the bar ends. Animations and width transitions stop under prefers-reduced-motion or a provider with motion reduce, and forced colours draw the track, fill and limit marker in system colours. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3gauge.md) · [JSON contract](../contracts/j3gauge.json) · [Documentation](https://j3w1.github.io/theme/components/j3gauge/)
