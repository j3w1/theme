# @j3w1/ui 5.0.0-alpha.0 — J3Badge brief

Theme 5.0.0-alpha.0 · Data display > Labels and status

Import `J3Badge` from `@j3w1/ui`.

A static badge adds no tab stop. When pressed is boolean, the badge is one button tab stop (Enter and Space activate it, drawing a 1 px solid v5 focus ring 2 px outside its edge). When removable is set on a non-toggle badge, its remove button is a tertiary icon-only J3Button tab stop drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge. Disabled badges are skipped.

Renders a compact square label or count at 16 px min-height with 0 4 px padding, a 1 px v5 line frame on v5 canvas, and 11 / 14 px mono text (v5.type.font-caption). Finite number labels are written as 1,200 in every locale; the default slot replaces label. quiet draws in v5 muted, ok in v5 green, warn in v5 gold, danger in v5 danger, info in v5 sky, and action in v5 accent with a matching v5 accent border; J3Status states resolve to their tones. Placed as a direct child of J3Chip, it renders as a 16 px rounded count pill (999 px radius, 10 / 16 px bold v5 heading on v5 track, switching to v5 canvas on a pressed chip, while tone action keeps v5 accent ink). When removable on a non-toggle badge, it renders a 32 px square tertiary icon-only J3Button with an 18 px close icon, labelled Remove plus the badge text (extracted from the default slot or label, else Remove); when using custom non-text slot content, supply label so the remove button names its target. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3badge.md) · [JSON contract](../contracts/j3badge.json) · [Documentation](https://j3w1.github.io/theme/components/j3badge/)
