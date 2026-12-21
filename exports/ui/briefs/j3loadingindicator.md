# @j3w1/ui 5.0.0-alpha.0 — J3LoadingIndicator brief

Theme 5.0.0-alpha.0 · Feedback > Progress

Import `J3LoadingIndicator` from `@j3w1/ui`.

The indicator adds no tab stop.

Exposes role status with a decorative spinning ring (aria-hidden) and a visible text label (default "Loading"); pass an empty string for icon-only placement inside a busy toast or control that supplies its own name. The ring draws a solid color.v5.accent top arc on color.v5.track sides, turning once every v5.motion-busy-turn (650 ms), at 16 px (default md), 12 px inline (sm, 1.5 px stroke) or 24 px block (lg), paired with v5.type.font-ui (11.5 px) text on 1.5 leading in v5 text rose with an 8 px gap. Under prefers-reduced-motion or a provider with motion reduce the ring stops turning and stays static. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3loadingindicator.md) · [JSON contract](../contracts/j3loadingindicator.json) · [Documentation](https://j3w1.github.io/theme/components/j3loadingindicator/)
