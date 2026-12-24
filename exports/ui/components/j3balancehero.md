# @j3w1/ui 5.0.0-alpha.0 — J3BalanceHero

Theme 5.0.0-alpha.0 · Finance > Amounts

[Documentation](https://j3w1.github.io/theme/components/j3balancehero/)

Lead a treasury screen with the primary balance, an approximate conversion, today’s change and a session privacy eye.

## Example

```vue
<script setup lang="ts">
import { J3BalanceHero, J3QuickActions } from "@j3w1/ui";
</script>

<template>
  <J3BalanceHero
    label="Treasury balance"
    :amount="126480.5"
    currency="USD"
    :approx-amount="916793.9"
    approx-currency="CNY"
    :change="{ pct: 2.4, amount: 2960 }"
    :sparkline="[118200, 119450, 121300, 126480.5]"
    as-of="14:02"
  >
    <template #actions>
      <J3QuickActions />
    </template>
  </J3BalanceHero>
</template>
```

## Usage

Toggling the eye masks every J3Money amount on screen to width-preserving dots for the session. Keep the "as of" time beside the label.

### Do and don't

- Do: Show the balance first and make the last update easy to find.
- Don't: Avoid presenting an approximate conversion as a second available balance.

### On phones

The amount adapts to the card width. Tap the eye to mask the session.

### Anatomy

The header pairs the account with its update time. The balance sits above today’s change and the approximate conversion.

## States

- Live · with change & sparkline
- Stale
- Loading
- Empty
- Error

## Keyboard

In the live state, unless the provided privacy ref is readonly, Tab reaches the privacy eye toggle button (a tertiary icon-only J3Button drawing J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only) and then any interactive controls placed in the actions footer slot. Pressing Enter or Space on the eye toggles the provided privacy ref when present or session privacy otherwise and emits privacy with the new boolean state. In the error state, Tab reaches J3ErrorState's Retry button; loading and empty states add no tab stop.

## Accessibility

Renders a framed section on v5 canvas with a 1 px v5 control border, 12 px padding, 8 px gaps, container-type inline-size, and a level-2 J3PageHeader underlined by a one-device-pixel v5 title line (D-058). The header pairs the optional tabular freshness stamp (v5 subtle, or v5 gold with a warning glyph when stale) with a tertiary icon-only eye toggle button backed by usePrivacyMode() (exposing aria-pressed and switching its accessible name between "Hide amounts" and "Show amounts" with the same privacy scope as J3Money. A provided privacy ref takes precedence over sessionStorage and a readonly ref disables the toggle). The primary figure delegates to J3Money at size hero (32 / 36 px on D-061 rem scales, kind balance, code true, optional change pill and mini sparkline), followed by an optional approximate conversion line (decorative ≈ plus row-size neutral J3Money when approxAmount is finite and approxCurrency is set) and an optional footer bordered by 1 px v5 line for the actions slot. loading sets aria-busy true with a two-line J3Skeleton, empty renders the centred finance empty block with a 1 px v5 data-rule hairline (D-073) and neutral 0 figure, and error delegates to J3ErrorState ("Balance unavailable") forwarding retry. At 480 px and narrower, the header actions wrap below the heading with space-between alignment and zero horizontal overflow. Selection follows the provider and defaults to on for content.

## Focus ring

- The session privacy toggle button (in the live state): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Total balance"` | Visible or accessible name of the control. |
| `amount` | `number` | No | `0` | Available balance in major currency units. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `approxAmount` | `number` | No | — | Estimated value after conversion. |
| `approxCurrency` | `string` | No | — | Currency of the estimated value. |
| `change` | `J3MoneyChange` | No | — | Today’s amount and percentage change. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `asOf` | `string` | No | — | Time of the most recent update. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `empty` | `boolean` | No | `false` | Show the “No balance yet” block instead of the amount. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `actions` | — | Actions below the balance. |

| Event | Payload | Description |
| --- | --- | --- |
| `retry` | — | Emits the request to retry the operation. |
| `privacy` | `masked: boolean` | Emits the new session masking state. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-line`
- `--color-v5-money-label`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3AmountField](https://j3w1.github.io/theme/components/j3amountfield/)
- [J3QuickActions](https://j3w1.github.io/theme/components/j3quickactions/)
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
