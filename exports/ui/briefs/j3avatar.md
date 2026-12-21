# @j3w1/ui 5.0.0-alpha.0 — J3Avatar brief

Theme 5.0.0-alpha.0 · Data display > Labels and status

Import `J3Avatar` from `@j3w1/ui`.

The avatar adds no tab stop.

Renders a circular span sized in rem from size (default 28 px) so it scales with root text size; draws a 1 px v5 line frame on v5 canvas with bold 12 / 12 px v5 heading initials (first two characters of name, or ? when unset). An informative portrait requires name (or an explicit aria-label or aria-labelledby): with name or presence it exposes role img and aria-label combining them with a middot (e.g. Ana · online), with only caller aria-label or aria-labelledby it exposes role img with that caller name, and without any name it is hidden from assistive technology as decorative (aria-hidden true, no role img). When src is provided it renders a covering image with empty alt and falls back to initials if the image fails to load (including a server-rendered image that already failed before hydration), resetting when src changes. Optional presence renders an 8 px bottom-right dot framed by a 1 px v5 canvas cutout ring, distinguished by both colour and shape: online filled v5 green, away half v5 gold, busy v5 danger with a horizontal v5 canvas bar, and offline a hollow v5 muted ring. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3avatar.md) · [JSON contract](../contracts/j3avatar.json) · [Documentation](https://j3w1.github.io/theme/components/j3avatar/)
