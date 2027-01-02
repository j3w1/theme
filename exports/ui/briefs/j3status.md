# @j3w1/ui 5.8.1 — J3Status brief

Theme 5.8.1 · Data display > Labels and status

Import `J3Status` from `@j3w1/ui`.

The status adds no tab stop.

Shows one glyph and a word, never colour alone: the word is the default slot, else the label, else the state's word (Needs you for needs-you, Waiting for waiting, Blocked with a danger cross for blocked, Down for down); a failed, fail, error or absent state labelled offline keeps that label but takes the failed glyph and tone. Operational states follow Orca's cues: working uses v5 gold with a 2 x 4 upright moving dot spinner that stands still under reduced motion, needs-you and waiting use v5 status-attention orange (v5 orange-solid in solid variant), merged uses v5 status-merged purple (v5 merged-solid in solid variant) with a merge mark, review uses v5 heading white, queued uses darker secondary rose v5 muted with an empty ring, and ok/success and failed/error keep status-ok green and status-danger red. Each state has one glyph (a check only for ok and success); presence states (online, away, busy, offline, also set by those labels) show an 8 px presence dot told apart by shape (filled, half, bar, hollow ring) as their only glyph. The glyph is hidden from assistive technology. The glyph is 9 px at the chip's 11.5 px text (8 px at sm) and scales with the text. The chip is 16 px tall (14 px at size sm) on a 12 % tint of its tone, never truncated or wrapped; variants plain, tinted (default), boxed (a 1 px frame) and solid. live pulses the same glyph or dot with v5.motion-progress-slide and stops under reduced motion. A count is shown in the chip and read as its number only, written as 1,200 in every locale. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3status.md) · [JSON contract](../contracts/j3status.json) · [Documentation](https://j3w1.github.io/theme/components/j3status/)
