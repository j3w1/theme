# @j3w1/ui 5.0.0-alpha.0 — J3FxRate brief

Theme 5.0.0-alpha.0 · Finance > Markets

Import `J3FxRate` from `@j3w1/ui`.

Live, stale, loading and empty quotes add no tab stop. In the error state, the Retry button delegates to J3ErrorState's primary J3Button and draws a 1 px solid v5 focus red ring 1 px outside its edge on keyboard focus only.

Renders a currency-pair quote card on v5 canvas with a 1 px v5 control frame, the pair with overlapping fixed-pixel J3CurrencyCoin marks (24 px) when the app gives both base and quote, tabular exchange-rate figures following comma thousands and dot decimals (never spaces in thousands) with 0.72 em fractional digits mixed 75 % into canvas, an optional directional change pill built on J3Status (unsigned percentage plus arrow), an optional inline 84 x 26 px mini sparkline (ignoring sparse holes and non-finite entries), and, when the app gives both bid and ask, a spread row in basis points over a 1 px v5 hairline. Quotes older than 15 minutes (or stale true) switch to the v5 gold stale warning with a decorative warning glyph; rate updates announce politely via an aria-live region and flash 14 % money-in or money-out over v5 raised for 600 ms unless reduced motion is active. Non-positive or non-finite rates or empty true show the centred finance empty state (clearing any prior live-region announcement and previous-rate history); loading delegates to J3Skeleton and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3fxrate.md) · [JSON contract](../contracts/j3fxrate.json) · [Documentation](https://j3w1.github.io/theme/components/j3fxrate/)
