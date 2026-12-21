# @j3w1/ui 5.0.0-alpha.0 — J3CashFlow

Theme 5.0.0-alpha.0 · Finance > Ledger

[Documentation](https://j3w1.github.io/theme/components/j3cashflow/)

Compare incoming and outgoing totals per period using green and red bars on quiet dark tracks.

## Example

```vue
<script setup lang="ts">
import { J3CashFlow, type J3CashFlowPeriod } from "@j3w1/ui";

const periods: readonly J3CashFlowPeriod[] = [
  { label: "Jul", in: 42100, out: 31400 },
  { label: "Aug", in: 48900, out: 35200 },
  { label: "Sep", in: 39400, out: 41800 },
  { label: "Oct", in: 56200, out: 38900 },
  { label: "Nov", in: 61800, out: 44100 },
  { label: "Dec", in: 53400, out: 32700 },
];
</script>

<template>
  <J3CashFlow title="6-month cash flow" currency="USD" :periods="periods" />
</template>
```

## Usage

Keep in green and out red with zero blue. Selecting a period inspects its exact inflow and outflow.

### On phones

Tap a period for inflow and outflow. The table shows exact totals.

## States

- Six periods
- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and each period column button (1 px solid v5 focus ring 2 px outside its edge). Focusing a period opens the polite status readout below the chart; ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home and End move focus across periods with wrapping, and Enter or Space emits select with the period.

## Accessibility

Compares incoming (color.v5.money-in) and outgoing (color.v5.money-out) bars on color.v5.hairline tracks inside a framed v5 canvas card with baseline-aligned In, Out, and Net J3Money totals. Each period button sits inside a listitem wrapper in a named role list and uses a coarse-pointer horizontal J3ScrollArea rail when pointer: coarse is active. Each chart uses one currency (A150): mismatched periods keep their original units and the aggregate displays an em dash named Mixed currencies with one development warning. Incoming and outgoing fields give direction, and their magnitudes are used consistently in bars, totals, period labels, and the semantic J3Table. Browser privacy masks amounts, and the shared first-paint guard hides clear period labels before hydration. Provide a request-scoped J3_PRIVACY_KEY set to true to omit clear financial values from HTTP markup and use the same value for hydration. Loading renders a three-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; empty periods render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

## Focus ring

- Each period column button: 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `title` | `string` | No | `"Cash flow"` |
| `currency` | `string` | No | `"USD"` |
| `periods` | `readonly J3CashFlowPeriod[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `error` | `string` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `select` | `period: J3CashFlowPeriod` |
| `retry` | — |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-money-out`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-20`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Ledger](https://j3w1.github.io/theme/components/j3ledger/)
- [J3Reconcile](https://j3w1.github.io/theme/components/j3reconcile/)
- [J3AllocationSplit](https://j3w1.github.io/theme/components/j3allocationsplit/)
