# @j3w1/ui 5.0.0-alpha.0 — J3Skeleton brief

Theme 5.0.0-alpha.0 · Feedback > Progress

Import `J3Skeleton` from `@j3w1/ui`.

The placeholder adds no tab stop.

Exposes role status with aria-label (default "Loading") to name the loading region while reserving the height of upcoming content. Draws 10 px pill lines in v1.38's repeating widths (86 %, 100 %, 67 %, 73 %) separated by 7 px gaps, and an optional 28 px circular avatar placeholder hidden from assistive technology with an 8 px gap. Uses color.v5.skeleton (#160b0b, D-057) as the base with one synchronized color.v5.track (#241414) sweep band locked to the block's inline-size container over a 2 s linear cycle (1.6 s sweep from 0 % to 80 %, then 0.4 s rest); under prefers-reduced-motion or a provider with motion reduce the sweep stops and leaves a static base. Empty data is never shown as a skeleton. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3skeleton.md) · [JSON contract](../contracts/j3skeleton.json) · [Documentation](https://j3w1.github.io/theme/components/j3skeleton/)
