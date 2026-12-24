# @j3w1/ui 5.0.0-alpha.0 — J3Budget

Theme 5.0.0-alpha.0 · Finance > Planning

[Documentation](https://j3w1.github.io/theme/components/j3budget/)

Track spending against a limit as a progress bar and ring with On track, Near limit and Over budget states.

## Example

```vue
<script setup lang="ts">
import { J3Budget } from "@j3w1/ui";
</script>

<template>
  <J3Budget
    label="Monthly freight budget"
    :spent="18400"
    :limit="26000"
    currency="USD"
    period="Dec 2026 · day 14 of 31"
    :pace-pct="55"
  />
</template>
```

## Usage

Pass pacePct to mark expected spend-to-date on the bar. Colours stay within green, gold and theme red.

### Do and don't

- Do: Pass pacePct to mark expected spend-to-date on the bar. Colours stay within green, gold and theme red.
- Don't: Avoid using colour as the only indication of a change.

### On phones

The ring and spending bar stack when space is tight.

### Anatomy

The ring shows the share spent. The marker on the bar compares spending with the expected pace.

## States

- On track · bar + ring
- Near limit · bar
- Over budget · ring
- Loading

## Keyboard

Adds no focusable element or tab stop of its own.

## Accessibility

Tracks spending against a limit inside a framed v5 canvas card with a J3Status pill (On track in color.v5.money-in, Near limit in color.v5.gold, or Over budget in color.v5.accent), a circular 84 x 84 px SVG ring (track in color.v5.track, aria-hidden) paired with tabular percentage text, and/or a role meter bar on color.v5.track with an optional pacePct marker in color.v5.heading framed by a 1 px color.v5.canvas border. Spent and limit use the same instance currency (A150). Spent, limit, and remaining/over figures render through J3Money. Privacy masks amounts and uses a percentage meter (0–100). The meter value stays within its range while its accessible value text gives actual usage. The shared first-paint guard hides the clear meter before hydration. Provide a request-scoped J3_PRIVACY_KEY set to true to omit clear amounts from HTTP markup and use the same value for hydration. Loading renders a three-line J3Skeleton with aria-busy; non-positive limits render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | `"Budget"` | Name of the budget. Without it the card is named “Budget”. |
| `spent` | `number` | No | `0` | Amount already used. |
| `limit` | `number` | No | — | Maximum allowed amount. Without it the card shows “No budget cap set”. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `variant` | `"bar" \| "ring" \| "both"` | No | `"both"` | Choose a visual treatment. |
| `period` | `string` | No | — | Reporting interval. Without it the line under the name is left out. |
| `pacePct` | `number` | No | — | Expected usage by this point in the period. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-slow`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-10`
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
