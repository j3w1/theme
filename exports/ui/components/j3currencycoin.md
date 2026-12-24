# @j3w1/ui 5.0.0-alpha.0 — J3CurrencyCoin

Theme 5.0.0-alpha.0 · Finance > Amounts

[Documentation](https://j3w1.github.io/theme/components/j3currencycoin/)

Mark a currency in a circular badge, or overlap two coins for an FX pair.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3CurrencyCoin } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3CurrencyCoin code="USD" :size="24" />
    <J3CurrencyCoin code="USD" quote="CNY" :size="24" />
    <J3CurrencyCoin code="XTS" quote="XXX" :size="32" />
  </J3Cluster>
</template>
```

## Usage

Keep each coin circular with a crisp hairline ring. Pass quote to overlap a pair without stretching either mark.

### Do and don't

- Do: Keep each coin circular with a crisp hairline ring. Pass quote to overlap a pair without stretching either mark.
- Don't: Avoid using colour as the only indication of a change.

### On phones

The front coin keeps its cut ring. Short codes fit inside the circular mark.

### Anatomy

The front coin identifies the base. A black ring separates it from the quote behind it.

## States

- Single · USD
- Pair · USD / CNY
- Code fallback · XTS / XXX

## Keyboard

The currency mark adds no tab stop.

## Accessibility

Renders one circular 1:1 currency mark or an overlapping FX pair (base in front with a 2 px canvas cut ring, quote overlapped by −4 px) with role img and a spoken aria-label naming the currency or pair. Size is clamped to 16..48 px (finite negative values clamp to 16 px; omitted, 0 or non-finite values default to 24 px) and stays a fixed-pixel sprite under text scaling so coins keep crisp circular geometry beside scaled text. Known currencies show their symbol on pairs and single coins (or their uppercase code on a single coin when showCode is true); empty or omitted codes fall back to USD, while unknown or short non-empty codes are uppercased and sliced up to three characters scaled to fit without clipping (for example XTS renders as XTS and a renders as A). Every hairline ring and foreground derives from approved v5 colour roles with zero literal colours. The coin is chrome, so selection defaults to off unless selectable overrides it.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` | The front currency. |
| `quote` | `string` | No | — | Optional second currency behind the first. |
| `size` | `number` | No | `24` | Circle diameter in pixels. |
| `showCode` | `boolean` | No | `false` | Use the three-letter code on a single coin. Pairs prefer symbols. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-out`
- `--color-v5-rose`
- `--color-v5-violet`
- `--v5-size-hair`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
- [J3AmountField](https://j3w1.github.io/theme/components/j3amountfield/)
- [J3QuickActions](https://j3w1.github.io/theme/components/j3quickactions/)
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
