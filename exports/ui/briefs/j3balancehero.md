# @j3w1/ui 5.0.0-alpha.0 — J3BalanceHero brief

Theme 5.0.0-alpha.0 · Finance > Amounts

Import `J3BalanceHero` from `@j3w1/ui`.

In the live state, Tab reaches the session privacy eye toggle button (a tertiary icon-only J3Button drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only) and then any interactive controls placed in the actions footer slot. Pressing Enter or Space on the eye toggles session privacy across all J3Money instances and emits privacy with the new boolean state. In the error state, Tab reaches J3ErrorState's Retry button; loading and empty states add no tab stop.

Renders a framed section on v5 canvas with a 1 px v5 control border, 12 px padding, 8 px gaps, container-type inline-size, and a level-2 J3PageHeader underlined by a one-device-pixel v5 title line (D-058). The header pairs the optional tabular freshness stamp (v5 subtle, or v5 gold with a warning glyph when stale) with a tertiary icon-only eye toggle button backed by usePrivacyMode() (exposing aria-pressed and switching its accessible name between "Hide amounts" and "Show amounts" while persisting j3-privacy in sessionStorage and masking every J3Money figure on screen). The primary figure delegates to J3Money at size hero (32 / 36 px on D-061 rem scales, kind balance, code true, optional change pill and mini sparkline), followed by an optional approximate conversion line (decorative ≈ plus row-size neutral J3Money when approxAmount is finite and approxCurrency is set) and an optional footer bordered by 1 px v5 line for the actions slot. loading sets aria-busy true with a two-line J3Skeleton, empty renders the centred finance empty block with a 1 px v5 data-rule hairline (D-073) and neutral 0 figure, and error delegates to J3ErrorState ("Balance unavailable") forwarding retry. At 480 px and narrower, the header actions wrap below the heading with space-between alignment and zero horizontal overflow. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3balancehero.md) · [JSON contract](../contracts/j3balancehero.json) · [Documentation](https://j3w1.github.io/theme/components/j3balancehero/)
