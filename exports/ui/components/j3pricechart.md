# @j3w1/ui 5.0.0-alpha.0 — J3PriceChart

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3pricechart/)

Track portfolio values or inspect exchange rates with open, high, low and close candles.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3PriceChart, type J3ChoiceValue, type J3PriceChartPoint } from "@j3w1/ui";

const range = ref<J3ChoiceValue>("1M");

const points: readonly J3PriceChartPoint[] = [
  { label: "Nov 15", value: 118200 },
  { label: "Nov 19", value: 119450 },
  { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 },
  { label: "Dec 01", value: 118900 },
  { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 },
  { label: "Dec 10", value: 123100 },
  { label: "Dec 12", value: 124250 },
  { label: "Dec 14", value: 126480 },
];
</script>

<template>
  <J3PriceChart
    v-model:range="range"
    title="Treasury net value"
    currency="USD"
    :points="points"
    :baseline="119000"
    as-of="14:02"
    source="Desk mark"
    :height="180"
  />
</template>
```

## Usage

Compare against the opening level. Use candlestick mode to expose the full trading range.

### Do and don't

- Do: Compare against the opening level. Use candlestick mode to expose the full trading range.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Tap the curve or candle to inspect a date. On narrow plots, prices may be abbreviated and some dates may be omitted. Choose View as table for candlestick prices to four decimal places and area prices with up to 15 decimal places.

### Anatomy

The first price anchors the colour split. The crosshair connects the selected date to its price.

## States

- Live · green/red split
- Stale
- Loading
- Empty
- Error

## Keyboard

Tab moves through the View as table / View as chart J3Button toggle (1 px focus ring offset 2 px outward), the interactive price chart slider (role slider; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End scrub observations with a 1 px focus ring offset 2 px outward; in candlestick mode Enter or Space emits select for the focused candle), and the embedded J3TimeRange radio group in area mode (1 px inset focus ring). Pressing Escape during a pointer drag cancels the scrub and restores the prior index. In the error state, the J3ErrorState Retry button is reachable by Tab.

## Accessibility

Framed portfolio and market price chart card on v5 canvas with a 1 px v5 control border, container-type inline-size, and zero blue series tokens (decision 314). Supports area mode (green color.v5.money-in above the dashed color.v5.structure baseline and red color.v5.money-out below it, soft area fade, right-side tabular axis ticks over color.v5.data-rule gridlines, hover and pointer-drag crosshair with live J3Money header and change pill, plus embedded J3TimeRange) and candlestick mode (OHLC range candles with Higher close / Lower close legend, interactive slider, and tooltip). The chart reserves at least a third of its width for the series. It shortens price labels or omits labels that cannot fit. View as table shows a semantic HTML table without those abbreviations. Candlestick prices display four decimal places. Area prices display up to 15 decimal places. Respects usePrivacyMode masking across the live J3Money header, change pill, axis ticks, slider aria-valuetext, candlestick canvas, and table values. Uses O(n) range calculation, skips sparse holes and non-finite points, resets hover and drag state when the title, points array, mode, range or currency changes. Change the title to identify a new instrument when reusing the same points array. It renders the centred finance empty state when fewer than two finite points are present, delegates loading to J3Skeleton with aria-busy, and delegates error to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

## Focus ring

- The interactive price chart slider (area canvas or candlestick plot): 1 px solid v5 focus red, 2 px outside its edge.
- The time-range group's one tab stop (area mode): 1 px solid v5 focus red, 1 px inside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | — | Heading and accessible name of the chart. Without it no heading shows and the accessible name is “Price chart”. |
| `mode` | `"area" \| "candlestick"` | No | `"area"` | Use area for closing values or candlestick for open, high, low and close. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `points` | `readonly J3PriceChartPoint[]` | No | — | Time-ordered prices or OHLC records. |
| `baseline` | `number` | No | — | Reference level for gains and losses. |
| `range` | `string \| number` | No | `"1M"` | Selected period for the displayed series. |
| `ranges` | `readonly J3SegmentedItem[]` | No | — | Available time windows. |
| `asOf` | `string` | No | — | Time of the latest price. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin of the displayed data. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `height` | `number` | No | `180` | Height of the visible area in pixels. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:range` | `value: string \| number` | Write the new value to range. |
| `select` | `point: J3PriceChartSelectPayload` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-rose`
- `--color-v5-structure`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-20`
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
- [J3FxRate](https://j3w1.github.io/theme/components/j3fxrate/)
- [J3FxConverter](https://j3w1.github.io/theme/components/j3fxconverter/)
- [J3AssetRow](https://j3w1.github.io/theme/components/j3assetrow/)
