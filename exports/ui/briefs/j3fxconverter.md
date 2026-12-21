# @j3w1/ui 5.0.0-alpha.0 — J3FxConverter brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3FxConverter` from `@j3w1/ui`.

Tab moves in source order across the send amount input (whose 1 px box border turns v5 focus red on any focus with no outline), the source currency J3Select trigger (2 px focus ring), the tertiary currency swap J3Button (J3Button's 2 px focus ring), the target currency J3Select trigger (2 px focus ring), and the primary convert or refresh J3Button (1 px focus ring). Enter or Space activates the swap button, currency selectors, or conversion action; Escape closes an open currency selector.

Interactive currency converter card on v5 canvas with a 1 px v5 control frame, container-type inline-size, and live comma-grouped numeric input parsing that clamps negative, non-finite, and overflow values safely to 0 without leaking NaN or Infinity. The source currency selector sits inside the amount box at 82 px width with its label visually hidden while keeping its full accessible name; the swap button carries a dynamic aria-label naming both currencies and exchanges source and target in place. Shows the live 4-decimal pair rate (resolving direct or positive finite inverse rates from rates), quote freshness with v5 gold stale warning past 15 minutes, recipient output with fixed-pixel J3CurrencyCoin and card-size J3Money, desk fee breakdown, and a primary Lock & convert (or Refresh quote when stale) button disabled when the amount is 0. Loading delegates to J3Skeleton and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3fxconverter.md) · [JSON contract](../contracts/j3fxconverter.json) · [Documentation](https://j3w1.github.io/theme/components/j3fxconverter/)
