# @j3w1/ui 5.0.0-alpha.0 — J3Diagnostics brief

Theme 5.0.0-alpha.0 · Developer tools > Runtime

Import `J3Diagnostics` from `@j3w1/ui`.

Each diagnostic row is a native button inside a role listitem wrapper in document order. Tab moves between rows and Enter or Space emits select with the row's diagnostic item. A clean list (0 problems) adds no tab stop.

Renders a section on v5 canvas in a 1 px v5 line frame (up to 420 px) with a Problems header showing exact error and warning counts. Each listitem wraps a native button (preserving button role and severity in its accessible name) using a 16 px / 1fr / bounded location grid with a hidden severity glyph (× in money-out, ! in gold, i in sky), a message in v5 rose that turns heading on keyboard focus (with bold gold warning prefix on warnings), and a wrapping tabular-nums file:line[:column] location in v5 subtle. When items is empty, renders a polite status region (role status, aria-live polite) with a money-in ✓ glyph and "0 problems". Selection follows the provider and defaults to on for content.

[Example and API](../components/j3diagnostics.md) · [JSON contract](../contracts/j3diagnostics.json) · [Documentation](https://j3w1.github.io/theme/components/j3diagnostics/)
