# @j3w1/ui 5.0.0-alpha.0 — J3FxRate

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3fxrate/)

Quote a currency pair with bid/ask spread, change pill, sparkline, 600 ms flash and stale freshness warning.

## Example

```vue
<script setup lang="ts">
import { J3FxRate } from "@j3w1/ui";
</script>

<template>
  <J3FxRate
    base="USD"
    quote="CNY"
    :rate="7.2485"
    :bid="7.2473"
    :ask="7.2497"
    :change-pct="0.42"
    as-of="14:02"
    source="Interbank mid"
    :age-minutes="2"
    :sparkline="[7.21, 7.22, 7.218, 7.232, 7.241, 7.239, 7.2485]"
  />
</template>
```

## Usage

Always pair the rate with its "as of" time and source. Quotes older than 15 minutes switch to the stale warning state automatically.

### Do and don't

- Do: Always pair the rate with its "as of" time and source. Quotes older than 15 minutes switch to the stale warning state automatically.
- Don't: Avoid using colour as the only indication of a change.

### On phones

The change stays beside the pair. The source and time wrap below the pair name.

### Anatomy

Read the base and quote first, then the rate, bid, ask and spread.

## States

- Live · fresh
- Stale (> 15 min)
- Loading
- Empty
- Error

## Keyboard

Live, stale, loading and empty quotes add no tab stop. In the error state, the Retry button delegates to J3ErrorState's primary J3Button and draws a 1 px solid v5 focus red ring 1 px outside its edge on keyboard focus only.

## Accessibility

Renders a currency-pair quote card on v5 canvas with a 1 px v5 control frame, the pair with overlapping fixed-pixel J3CurrencyCoin marks (24 px) when the app gives both base and quote, tabular exchange-rate figures following comma thousands and dot decimals (never spaces in thousands) with 0.72 em fractional digits mixed 75 % into canvas, an optional directional change pill built on J3Status (unsigned percentage plus arrow), an optional inline 84 x 26 px mini sparkline (ignoring sparse holes and non-finite entries), and, when the app gives both bid and ask, a spread row in basis points over a 1 px v5 hairline. Quotes older than 15 minutes (or stale true) switch to the v5 gold stale warning with a decorative warning glyph; rate updates announce politely via an aria-live region and flash 14 % money-in or money-out over v5 raised for 600 ms unless reduced motion is active. Non-positive or non-finite rates or empty true show the centred finance empty state (clearing any prior live-region announcement and previous-rate history); loading delegates to J3Skeleton and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `base` | `string` | No | — | First currency in the pair. The pair shows only when base and quote are both set. |
| `quote` | `string` | No | — | Currency used to price one unit of the base. The pair shows only when base and quote are both set. |
| `rate` | `number` | No | — | Exchange rate between the selected currencies. Without it the card shows “No rate quoted”. |
| `bid` | `number` | No | — | Current price to sell the base currency. The line shows only when bid and ask are both set. |
| `ask` | `number` | No | — | Current price to buy the base currency. The line shows only when bid and ask are both set. |
| `changePct` | `number` | No | — | Percentage change since the previous reading. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `asOf` | `string` | No | — | Time of the quote. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the quote. Without it the card names no source. |
| `ageMinutes` | `number` | No | — | Age of the quote in minutes. Without it only stale marks the quote as old. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `boolean` | No | `false` | Show the “No rate quoted” block instead of the rate. |
| `error` | `string` | No | — | Display the supplied error message. |
| `decimals` | `number` | No | `4` | Number of decimal places shown in the rate. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-raised`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
- [J3AmountField](https://j3w1.github.io/theme/components/j3amountfield/)
- [J3QuickActions](https://j3w1.github.io/theme/components/j3quickactions/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
