# @j3w1/ui 5.8.1 — J3AssetRow

Theme 5.8.1 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3assetrow/)

Display one account or instrument with a circular coin or initials, mini sparkline and value over change.

## Example

```vue
<script setup lang="ts">
import { J3AssetRow } from "@j3w1/ui";
</script>

<template>
  <J3AssetRow
    code="USD"
    name="US Dollar Reserve"
    subtitle="Alderstone Operating · USD"
    :amount="84240.5"
    currency="USD"
    :change-pct="1.84"
    :sparkline="[81200, 82100, 81950, 83100, 83800, 84240.5]"
    interactive
  />
</template>
```

## Usage

Keep the sparkline and tabular value right-aligned so rows scan cleanly in a watchlist or account list.

### Do and don't

- Do: Keep the sparkline and tabular value right-aligned so rows scan cleanly in a watchlist or account list.
- Don't: Avoid using colour as the only indication of a change.

### On phones

The sparkline yields space to the account name and current amount.

### Anatomy

A coin identifies the asset. The right edge aligns its value and percentage change.

## States

- Positive · interactive
- Negative · selected
- Initials fallback
- Loading

## Keyboard

When interactive is true (default), the row is one native button tab stop: Enter or Space activates it and emits select with { code, name, amount }, drawing a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only. When interactive is false or loading is true, the row adds no tab stop.

## Accessibility

Displays one account or market instrument in a four-column aligned grid: a fixed-pixel 32 px J3CurrencyCoin (or, when initials is set, a circular initials badge that is 32 px at the default text size and grows with text scaling, as its column does), wrapping account name and subtitle/code, an optional 68 x 22 px inline mini sparkline (hidden in containers at or below 550 px and on coarse pointers so values never crowd), and a right-aligned tabular J3Money figure over an optional unsigned directional change pill built on J3Status. Interactive rows expose aria-pressed reflecting selected, fill with color.v5.hover when selected or hovered under hover pointers, color.v5.on-hover / color.v5.on-press when hovered or pressed while selected, and color.v5.select when pressed. Respects usePrivacyMode masking through J3Money; loading renders an avatar J3Skeleton with aria-busy; forced-colors mode highlights selected rows in Highlight/HighlightText. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive asset row button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | No | `"USD"` | Short identifier shown beside the value. |
| `name` | `string` | No | — | Name of the account or instrument. Without it the row shows its code. |
| `subtitle` | `string` | No | — | Supporting text beneath the title. |
| `amount` | `number` | No | `0` | Numeric amount in the selected currency. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `changePct` | `number` | No | — | Percentage change since the previous reading. |
| `sparkline` | `readonly number[]` | No | — | Ordered values for the small trend line. |
| `initials` | `string` | No | — | Short text used when the image is unavailable. |
| `interactive` | `boolean` | No | `true` | Enable selection and keyboard interaction. |
| `selected` | `boolean` | No | `false` | Current selection. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `payload: J3AssetRowSelectPayload` | Emits the chosen entry. |

## Tokens

- `--color-v5-bright`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-2`
- `--v5-size-space-4`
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
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3Watchlist](https://j3w1.github.io/theme/components/j3watchlist/)
