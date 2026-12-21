# @j3w1/ui 5.0.0-alpha.0 — J3Stat brief

Theme 5.0.0-alpha.0 · Data display > Values

Import `J3Stat` from `@j3w1/ui`.

The stat block adds no tab stop. Interactive content placed in the default slot keeps its own keyboard order.

Pairs one metric label with a bold tabular figure and an optional qualifier or trailing slot content. When status is set (warn maps to warning, fail maps to failed), the label renders a J3Status with both glyph and word and propagates the status tone to the figure; without status, tone tints the figure (ok v5 green, warn v5 gold, danger v5 danger, info v5 status-info, quiet v5 muted, default v5 heading). Passing currency with a finite numeric value delegates formatting and spoken text to J3Money (default kind neutral); otherwise finite numbers format with comma grouping and a true minus sign. detail highlights gain prefixes (+, ↑, ▲) in v5 money-in green and loss prefixes (−, ↓, ▼ or a leading hyphen) in v5 money-out red without relying on colour alone. error exposes role alert with a 14 px warning J3Icon beside the message in place of the figure (and an active-red border when framed), and loading sets aria-busy true with a two-line J3Skeleton placeholder. Framed cards sit on v5 canvas with a 1 px v5 line border and 12 px padding. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3stat.md) · [JSON contract](../contracts/j3stat.json) · [Documentation](https://j3w1.github.io/theme/components/j3stat/)
