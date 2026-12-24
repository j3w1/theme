# @j3w1/ui 5.0.0-alpha.0 — J3PnLCalendar

Theme 5.0.0-alpha.0 · Finance > Planning

[Documentation](https://j3w1.github.io/theme/components/j3pnlcalendar/)

Map daily profit and loss across a month with green gain cells, red loss cells and neutral flat days.

## Example

```vue
<script setup lang="ts">
import { J3PnLCalendar, type J3PnLDay } from "@j3w1/ui";

const days: readonly J3PnLDay[] = [
  { day: 1, amount: 1420 },
  { day: 2, amount: -380 },
  { day: 3, amount: 920 },
  { day: 4, amount: 2150 },
  { day: 5, amount: 0 },
  { day: 6, amount: 0 },
  { day: 7, amount: 640 },
  { day: 8, amount: -1120 },
  { day: 9, amount: 1890 },
  { day: 10, amount: 740 },
  { day: 11, amount: 1310 },
  { day: 12, amount: -260 },
  { day: 13, amount: 0 },
  { day: 14, amount: 2480 },
  { day: 15, amount: 510 },
  { day: 16, amount: -690 },
  { day: 17, amount: 1190 },
  { day: 18, amount: 830 },
  { day: 19, amount: 0 },
  { day: 20, amount: 0 },
  { day: 21, amount: 1640 },
  { day: 22, amount: -410 },
  { day: 23, amount: 980 },
  { day: 24, amount: 1520 },
  { day: 25, amount: 0 },
  { day: 26, amount: 420 },
  { day: 27, amount: -890 },
  { day: 28, amount: 2110 },
];
</script>

<template>
  <J3PnLCalendar month="Dec 2026" currency="USD" :days="days" :start-offset="2" />
</template>
```

## Usage

Selecting any day shows its exact signed figure below the grid. Zero-activity days remain neutral dark.

### Do and don't

- Do: Selecting any day shows its exact signed figure below the grid. Zero-activity days remain neutral dark.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Tap a day to inspect the exact result or switch to the list of values.

### Anatomy

The grid groups daily results by weekday. Select a day to inspect the exact amount.

## States

- Monthly heat map
- Loading
- Empty

## Keyboard

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and the interactive calendar heat-map slider (role slider, 1 px solid v5 focus ring 2 px outside its edge). ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move across trading days updating the tooltip and aria-valuetext; Enter or Space selects the active day, emits select, and updates the status detail bar below the grid.

## Accessibility

Displays a framed monthly P&L heat map with a baseline-aligned Month net J3Money header, a 7-column Sun–Sat grid respecting startOffset, and a View as table toggle backed by J3Table. Gain days mix color.v5.money-in into color.v5.canvas, loss days mix color.v5.money-out into color.v5.canvas (capped at 32 % per A150 and decision 193 so loss text retains at least 4.5:1 AA contrast at the peak), and zero-activity days stay on color.v5.track; selecting a day reveals a polite status detail row over a color.v5.hairline divider. Each calendar uses one currency (A150): mismatched days keep their own units and the month net displays an em dash named Mixed currencies with one development warning. Missing days leave blank slots, and only observed days can be selected. Browser privacy hides amounts from the calendar and its accessible labels, with the shared first-paint guard covering the clear slider before hydration. Provide a request-scoped J3_PRIVACY_KEY set to true to omit clear financial values from HTTP markup and use the same value for hydration. Loading renders a two-line J3Skeleton with aria-busy; empty days render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

## Focus ring

- The calendar heat-map slider surface (role slider): 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `month` | `string` | No | — | Month shown in the calendar. Without it no month shows and a day has only its number. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `days` | `readonly J3PnLDay[]` | No | — | Days included in the view. |
| `startOffset` | `number` | No | `0` | Number of empty cells before the first day. Without it day 1 sits under Sunday. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `day: J3PnLDay` | Emits the chosen entry. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-rose`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-10`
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
