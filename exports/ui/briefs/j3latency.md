# @j3w1/ui 5.0.0-alpha.0 — J3Latency brief

Theme 5.0.0-alpha.0 · Charts > Status

Import `J3Latency` from `@j3w1/ui`.

When recent samples are supplied in items, Tab reaches the compact sparkline slider surface (role slider), which supports ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End, Enter, Space and Escape and draws a 1 px solid v5 focus ring 2 px inside its edge on keyboard focus only, never after a mouse press. Without items, the component adds no tab stop.

Combines a J3Gauge millisecond meter (unit " ms", default max 500, default label "Latency") with an optional compact J3Chart sparkline labelled "Last 7 samples" in a wrapping flex container with 8 px gaps and 11.5 px UI typography. Values include their ms unit, and the meter and sparkline adapt cleanly to narrow panels without horizontal overflow. Selection follows the provider, defaults to on for content, and forwards to both inner components.

[Example and API](../components/j3latency.md) · [JSON contract](../contracts/j3latency.json) · [Documentation](https://j3w1.github.io/theme/components/j3latency/)
