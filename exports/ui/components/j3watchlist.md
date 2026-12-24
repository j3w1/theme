# @j3w1/ui 5.0.0-alpha.0 — J3Watchlist

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3watchlist/)

Filter tracked instruments across Watchlist, Gainers, Losers and All tabs beneath three market summary tiles.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Watchlist, type J3WatchlistItem, type J3WatchlistSummaryTile, type J3WatchlistTab } from "@j3w1/ui";

const tab = ref<J3WatchlistTab>("Watchlist");

const summary: readonly J3WatchlistSummaryTile[] = [
  { label: "USD / CNY", value: "7.2485", changePct: 0.42 },
  { label: "USD / PEN", value: "3.7420", changePct: -0.18 },
  { label: "EUR / USD", value: "1.0842", changePct: 0.15 },
];

const items: readonly J3WatchlistItem[] = [
  { code: "USD", name: "US Dollar Reserve", subtitle: "Alderstone Operating · USD", amount: 84240.5, currency: "USD", changePct: 1.84, sparkline: [81200, 82100, 81950, 83100, 83800, 84240.5], watched: true },
  { code: "CNY", name: "Renminbi Settlement", subtitle: "Supplier Clearing · CNY", amount: 305840, currency: "CNY", changePct: 0.62, sparkline: [301000, 302400, 303100, 302900, 304600, 305840], watched: true },
  { code: "PEN", name: "Sol Working Account", subtitle: "Retail Treasury · PEN", amount: 41280, currency: "PEN", changePct: -0.45, sparkline: [41900, 41820, 41650, 41700, 41420, 41280], watched: true },
  { code: "EUR", name: "Euro Escrows", subtitle: "Freight Buffer · EUR", amount: 14600, currency: "EUR", changePct: -0.92, sparkline: [14920, 14850, 14790, 14720, 14680, 14600], watched: false },
  { code: "GBP", name: "Sterling Hold", subtitle: "Sample Accounts · GBP", amount: 8940, currency: "GBP", changePct: 0.28, sparkline: [8890, 8900, 8915, 8910, 8925, 8940], watched: false },
];
</script>

<template>
  <J3Watchlist
    v-model:tab="tab"
    :summary="summary"
    :items="items"
    as-of="14:02"
    source="Delayed 10 min"
  />
</template>
```

## Usage

Always show the freshness note beside the tabs so readers know when quotes updated.

### Do and don't

- Do: Always show the freshness note beside the tabs so readers know when quotes updated.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Swipe the market tabs to change filters without compressing asset values.

### Anatomy

Market summaries sit above the filter tabs. Each row pairs an asset with its balance and change.

## States

- Watchlist tab
- Stale feed
- Loading
- Error

## Keyboard

Tab moves from the active J3Tabs market filter tab (ArrowLeft, ArrowRight, Home and End switch between Watchlist, Gainers, Losers and All with roving tabindex and a 1 px focus ring inset by 3 px) to each interactive J3AssetRow button in displayed order (Enter or Space emits select with a 1 px focus ring offset 2 px outward). In the error state, the J3ErrorState Retry button is reachable by Tab.

## Accessibility

Framed market watchlist card on v5 canvas with a 1 px v5 control border and container-type inline-size. Summary tiles display public quotes without privacy masking. Omit private values or mask them before passing them to the watchlist. Displays up to three market summary tiles (3 columns above 300 px container width, collapsing to single-column rows at or below 300 px) with tabular figures and optional J3Status change pills, a filter bar pairing J3Tabs (named "Market filter") with a tabular freshness timestamp (color.v5.gold warning when stale), and filtered J3AssetRow items (Watchlist filters watched !== false, Gainers sorts positive changePct descending, Losers sorts negative changePct ascending, All shows every valid item). When the active tab has no matching items, renders the centred finance zero-state; loading delegates to a 3-line J3Skeleton with aria-busy and error delegates to J3ErrorState forwarding retry. Selection follows the provider and defaults to on for content.

## Focus ring

- The active market filter tab stop: 1 px solid v5 focus red, 3 px inside its edge.
- Each interactive tracked asset row button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3WatchlistItem[]` | No | — | Ordered entries to display. |
| `summary` | `readonly J3WatchlistSummaryTile[]` | No | — | Summary displayed before the details. |
| `tab` | `string` | No | `"Watchlist"` | Parent value for tab. |
| `asOf` | `string` | No | — | Time of the latest quotes. Without it the “As of” part is left out. |
| `source` | `string` | No | — | Origin or delay of the quotes. Without it the list names no source. |
| `stale` | `boolean` | No | `false` | Warn that the data may be out of date. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:tab` | `value: J3WatchlistTab` | Write the new value to tab. |
| `select` | `payload: J3AssetRowSelectPayload` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-money-label`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-20`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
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
