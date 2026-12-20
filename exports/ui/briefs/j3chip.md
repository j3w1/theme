# @j3w1/ui 5.0.0-alpha.0 — J3Chip brief

Theme 5.0.0-alpha.0 · Data display > Labels and status

Import `J3Chip` from `@j3w1/ui`.

Static and unit chips add no tab stop. When pressed is boolean (on non-unit chips), the chip is a native button with aria-pressed (Tab reaches it, Enter and Space toggle it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle chip, its remove button is one tab stop (Enter or Space emits remove, drawing a 1 px solid v5 focus ring at 0 px offset). Disabled chips are skipped.

Renders a 22 px tall square tag, filter button, removable chip, or non-interactive currency unit at 11 / 20 px mono text (v5.type.font-caption) with 0 7 px padding. Static chips use a 1 px v5 line frame on v5 canvas with v5 hover under pointer and v5 text rose (or ok v5 green, warn v5 gold, danger v5 danger, info v5 sky, violet v5 violet, bright v5 heading); variant code uses v5 raised with v5 heading, variant version uses v5 raised with v5 text, and variant unit renders a non-interactive span sized with clamp(v5.type.font-caption, 0.7em, v5.type.font-h3) at 1.1 line-height so it scales beside monetary amounts. Toggle chips (pressed boolean) rest on v5 canvas with a 1 px v5 edge frame, take v5 ghost-hover under pointer when unpressed, and when aria-pressed is true fill with v5 select (with a v5 select border when enabled and a transparent border when disabled), v5 on-hover under pointer and v5 on-press while held (D-062), with bold v5 heading text. Removable chips draw a 7 px 1 px-stroke cross inside a 14 px square with an invisible 24 px hit target (v5 chip-remove at rest, v5 selected fill and v5 accent ink on hover and keyboard focus), labelled Remove plus the chip text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Disabled chips fade to 38 % with cursor not-allowed and no hover lift. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3chip.md) · [JSON contract](../contracts/j3chip.json) · [Documentation](https://j3w1.github.io/theme/components/j3chip/)
