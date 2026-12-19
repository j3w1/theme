# @j3w1/ui 5.0.0-alpha.0 — J3Status brief

Theme 4.0.0 · Data display > Labels and status

Import `J3Status` from `@j3w1/ui`.

The status adds no tab stop.

Shows one glyph and a word, never colour alone: the word is the default slot, else the label, else the state's word (Down for state down, or for a failed or absent state labelled offline when no label is shown). Each state has one glyph (a check only for ok and success); presence states (online, away, busy, offline, also set by those labels) show an 8 px presence dot told apart by shape (filled, half, bar, hollow ring) as their only glyph. The glyph is hidden from assistive technology. The glyph is 9 px at the chip's 11.5 px text (8 px at sm) and scales with the text. The chip is 16 px tall (14 px at size sm) on a 12 % tint of its tone, never truncated or wrapped; variants plain, tinted (default), boxed (a 1 px frame) and solid. live pulses the same glyph or dot with v5.motion-progress-slide and stops under reduced motion. A count is shown in the chip as a number and read with its noun, such as "3 items". Selection follows the provider and defaults to on for content.

[Example and API](../components/j3status.md) · [JSON contract](../contracts/j3status.json) · [Documentation](https://j3w1.github.io/theme/components/j3status/)
