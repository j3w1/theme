# @j3w1/ui 5.0.0-alpha.0 — J3FxConverter

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3fxconverter/)

Convert between two currencies with a swap action, live rate freshness and desk fee breakdown.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3FxConverter } from "@j3w1/ui";

const amount = ref(10000);
const from = ref("USD");
const to = ref("CNY");
// Sample rates. Your app passes its own quotes.
const rates = {
  "USD/CNY": 7.2485,
  "CNY/USD": 0.13796,
  "USD/PEN": 3.742,
  "PEN/USD": 0.26724,
  "EUR/USD": 1.0842,
  "USD/EUR": 0.9223,
  "CNY/PEN": 0.5162,
  "PEN/CNY": 1.9371,
};
</script>

<template>
  <J3FxConverter
    v-model:amount="amount"
    v-model:from="from"
    v-model:to="to"
    :rates="rates"
    :fee-pct="0.25"
    as-of="14:02"
    source="Desk quote"
    :age-minutes="3"
  />
</template>
```

## Usage

Swap exchanges source and target currencies in place. Stale quotes prompt a refresh before locking the conversion.

### Do and don't

- Do: Swap exchanges source and target currencies in place. Stale quotes prompt a refresh before locking the conversion.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Currency choices open in sheets. Swap keeps both amounts in the same column.

### Anatomy

The swap button reverses the pair. The result shows what the recipient gets after fees.

## States

- Ready
- Stale quote
- Loading
- Error

## Keyboard

Tab moves in source order across the send amount input (whose 1 px box border turns v5 focus red on any focus with no outline), the source currency J3Select trigger (1 px solid v5 focus red ring, 2 px outside its edge), the tertiary currency swap J3Button (J3Button's 1 px solid v5 focus red ring, 2 px outside its edge), the target currency J3Select trigger (1 px solid v5 focus red ring, 2 px outside its edge), and the primary convert or refresh J3Button (1 px solid v5 focus red ring, 1 px outside its edge), on keyboard focus only. Enter or Space activates the swap button, currency selectors, or conversion action; Escape closes an open currency selector.

## Accessibility

Interactive currency converter card on v5 canvas with a 1 px v5 control frame, container-type inline-size, and live comma-grouped numeric input parsing that rejects signs, scientific notation, and invalid characters while enforcing a consistent maximum supported amount across initial props, edits, paste, and converted results without leaking NaN or Infinity. The source currency selector sits inside the amount box at 82 px width with its label visually hidden while keeping its full accessible name; the swap button carries a dynamic aria-label naming both currencies and exchanges source and target in place. Shows the live 4-decimal pair rate (resolving same-currency pairs to 1 and cross-currency pairs from positive finite direct or inverse rates in rates, or an em dash when no valid quote exists), quote freshness with v5 gold stale warning past 15 minutes, recipient output with fixed-pixel J3CurrencyCoin and card-size J3Money (or a polite status unavailable-result message—"Amount out of range" on input or converted-result overflow, or "Quote unavailable" on an invalid cross-currency quote—rather than substituting zero or rate 1), desk fee breakdown when feePct is set, and a primary Lock & convert (or Refresh quote when stale) button disabled whenever the amount is 0 or invalid, the input or converted result overflows the supported range, a refused paste is showing its error, or the cross-currency quote is unavailable. Pasted or dropped text is read as in J3AmountField, with the same pasteLocale, except that a negative amount is refused: refused text changes nothing, sets aria-invalid and shows an example such as "Use digits like 1,234.56" in the result’s place until the next edit or amount. Loading delegates to J3Skeleton and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

## Focus ring

- The send amount input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The source currency selector trigger: 1 px solid v5 focus red, 2 px outside its edge.
- The currency swap button: J3Button's ring.
- The target currency selector trigger: 1 px solid v5 focus red, 2 px outside its edge.
- The primary convert or refresh button: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` | No | `0` | Numeric amount in the selected currency. Without it the amount is 0 and the convert button is off. |
| `from` | `string` | No | `"USD"` | Parent value for from. |
| `to` | `string` | No | `"CNY"` | Target currency code. The default is CNY. |
| `rates` | `Readonly<Record<string, number>>` | No | — | Exchange rates indexed by currency pair, such as USD/CNY. Without them, or without the chosen pair, the rate shows “—” and the convert button is off. |
| `feePct` | `number` | No | — | Fee charged as a percentage of the source amount. Without it no fee is taken and the fee line is left out. |
| `asOf` | `string` | No | — | Time of the quote. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the quote. Without it the card names no source. |
| `ageMinutes` | `number` | No | — | Age of the quote in minutes. Without it only stale marks the quote as old. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `pasteLocale` | `string` | No | — | BCP 47 tag of the format pasted and dropped text is written in, for example "de-DE" for 1.234,56. It has no fallback; unset, only the kit's 1,234.56 is read. Typing and display do not change. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `convert` | `payload: J3FxConvertPayload` | Fires when the user requests convert. |
| `update:amount` | `value: number` | Write the new value to amount. |
| `update:from` | `value: string` | Write the new value to from. |
| `update:to` | `value: string` | Write the new value to to. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-lead`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
- [J3AmountField](https://j3w1.github.io/theme/components/j3amountfield/)
- [J3QuickActions](https://j3w1.github.io/theme/components/j3quickactions/)
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
