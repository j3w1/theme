# @j3w1/ui 5.0.0-alpha.0 — J3Money

Theme 5.0.0-alpha.0 · Finance > Amounts

[Documentation](https://j3w1.github.io/theme/components/j3money/)

Show a balance or movement in four sizes with tabular digits and smaller decimals.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Money, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Cluster>
      <J3Money :amount="1240" signed />
      <J3Money :amount="-318.5" signed />
      <J3Money :amount="0" signed />
    </J3Cluster>
    <J3Money
      :amount="1234567.89"
      currency="CNY"
      size="hero"
      kind="balance"
      code
      :change="{ pct: 2.4, amount: 1240, currency: 'CNY' }"
      :sparkline="[118200, 119450, 121300, 126480.5]"
    />
  </J3Stack>
</template>
```

## Usage

Incoming funds use green and a plus sign. Outgoing funds use red and a minus sign. Zero, balances and masked amounts stay neutral.

### Do and don't

- Do: Put the sign before the symbol. Use an arrow and unsigned figures for a change over time.
- Don't: Never add an arrow to a signed amount or use colour alone.

### On phones

Amounts stay unbroken on one line and scroll horizontally if narrower than the figure; the unit code or note wraps onto another line when space is tight.

### Anatomy

1. **Sign** comes before the symbol for incoming and outgoing funds.
2. **Symbol and digits** share one size and colour. The smaller decimals stay on the same line.
3. **Change** uses one arrow with an unsigned amount and percentage.

## States

- Inflow (mint + sign)
- Outflow (danger + sign)
- Zero / neutral
- Disabled (38%)

## Keyboard

The amount adds no tab stop.

## Accessibility

Formats a monetary balance or movement in one consistent convention across every locale: comma thousands with no spaces, dot decimals, S/ for Peruvian soles (PEN), a true minus sign (−) and the sign before the currency symbol, with the numeric run isolated left-to-right so RTL containers keep host direction on the unit code or note. Movements never rely on colour alone: inflows carry a + sign in v5 money-in green, outflows a − sign in v5 money-out red, and zero, neutral, balance, category and masked amounts stay neutral in v5 money-neutral without a plus sign; directly disabled amounts render in v5 money-note at 38 % opacity with aria-disabled, while figures inside an aria-disabled ancestor shift to v5 money-note without adding a local opacity or aria-disabled attribute. Every figure exposes its spoken wording (or "masked amount" when masked) through visually hidden screen-reader text with aria-hidden on the visual digits and mask, never through a prohibited aria-label on a bare span. Four sizes follow v1.38 on D-061 rem scales with weight 700 and tabular figures: row 12 / 16 px, list 14 / 18 px (default), card 20 / 24 px and hero 32 / 36 px (−0.02em tracking); decimals sit at 0.72em in 75 % of the amount's colour mixed with canvas (77 % on outflow per A42 / D-048 to meet 4.5:1 contrast), aligned to the top on card and hero. code adds a non-interactive unit chip sized with clamp(caption, 0.70em, 15 px) and centred on the digits (hovering takes v5 hover); privacy masking hides the digits behind width-preserving dots (••••) sized via CSS grid so short figures never overflow, resolving in strict precedence order: explicit :masked="true" wins, a provided J3_PRIVACY_KEY Ref<boolean> scope supplies the next decision, explicit :masked="false" opts out of session privacy when no scope is provided, and otherwise J3Money adopts usePrivacyMode() (backed by sessionStorage j3-privacy=1) on mount. To omit clear amounts and change pills from the initial HTTP markup itself, server and client must agree via the exported J3_PRIVACY_KEY or the masked prop. Separately, when privacy state lives only in browser sessionStorage (j3-privacy=1), setting data-j3-privacy="1" on html before first paint hides clear digits, spoken text and change pills from both display and assistive technology until each figure mounts and stamps data-j3-hydrated="1" to apply its resolved privacy state. Amount changes hold a 22 % money tint for 600 ms and then ease out over 600 ms once the flash class clears (matching v1.38; no --v5-motion-flash-hold token exists yet), suppressing both tint and transition immediately when masked or disabled, and skipping under non-finite values, prefers-reduced-motion or provider motion reduce. At hero size, change renders a wrapping J3Status change pill with one decorative arrow, visually hidden direction text (Up, Down or Unchanged) and unsigned magnitudes (hidden while masked or non-finite), and sparkline renders a compact SVG trend line from finite points. A long amount scrolls inside its own box, which can cut a sliver off the characters at its edges at fractional positions; a container with at least 1 px of space there and no reversed direction can show them again with --j3-money-start-room: 1px at the start edge and, for an amount with no unit code or note, --j3-money-end-room: 1px at the end edge (both off by default). The amount must not be able to grow past its container, every J3Money inside the container inherits the setting, and at 125 % and 150 % zoom the text can move by one device pixel. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` | No | — | Numeric amount in major currency units. |
| `currency` | `string` | No | `"USD"` | Currency code that sets the symbol and decimal precision. |
| `locale` | `string` | No | — | Accepted for compatibility. Grouping and decimal marks stay consistent. |
| `kind` | `"in" \| "out" \| "neutral" \| "balance" \| "total" \| "own" \| "bill" \| "credit" \| "fee" \| "charge" \| "loan" \| "refund"` | No | — | Select the presentation for this content. |
| `size` | `"row" \| "list" \| "card" \| "hero"` | No | `"list"` | Choose row, list, card or hero. |
| `note` | `string` | No | — | Supporting note shown with the value. |
| `code` | `boolean` | No | `false` | Show the currency code beside the amount. |
| `masked` | `boolean` | No | — | Hide the value while preserving its width. |
| `tint` | `boolean` | No | `false` | Add side padding for a tinted table cell. |
| `disabled` | `boolean` | No | `false` | Dim the amount and stop its change flash. |
| `signed` | `boolean` | No | `false` | Compatibility flag. Movements always show a sign before the symbol. |
| `flash` | `boolean` | No | `false` | Accepted for compatibility and has no effect. Amount changes flash on their own. |
| `change` | `J3MoneyChange` | No | — | A signed change amount or percentage, displayed as unsigned figures with one arrow. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-neutral`
- `--color-v5-money-note`
- `--color-v5-money-out`
- `--color-v5-surface`
- `--color-v5-text`
- `--j3-money-end-room`
- `--j3-money-out-dec-mix`
- `--j3-money-start-room`
- `--v5-size-hair`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-lead`

## Related

- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
- [J3AmountField](https://j3w1.github.io/theme/components/j3amountfield/)
- [J3QuickActions](https://j3w1.github.io/theme/components/j3quickactions/)
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
