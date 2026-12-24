# @j3w1/ui 5.0.0-alpha.0 — J3AllocationSplit

Theme 5.0.0-alpha.0 · Finance > Ledger

[Documentation](https://j3w1.github.io/theme/components/j3allocationsplit/)

Break one total amount into proportional segments paired with a right-aligned tabular breakdown list.

## Example

```vue
<script lang="ts">
import type { J3AllocationSplitItem } from "@j3w1/ui";

export const costs: readonly J3AllocationSplitItem[] = [
  { id: "goods", label: "Inventory goods", amount: 64200, color: "money-in" },
  { id: "freight", label: "Ocean freight", amount: 18400, color: "gold" },
  { id: "customs", label: "Duties & customs", amount: 9850, color: "violet" },
  { id: "fx", label: "FX reserve buffer", amount: 6100, color: "rose" },
  { id: "fees", label: "Bank & desk fees", amount: 1450, color: "accent" },
];
</script>

<script setup lang="ts">
import { J3AllocationSplit } from "@j3w1/ui";
</script>

<template>
  <J3AllocationSplit title="December settlement split" currency="USD" :items="costs" />
</template>
```

## Usage

Hovering or selecting a row highlights its segment. An empty split renders a 1 px hairline track with 0 and a short caption.

### Do and don't

- Do: Hovering or selecting a row highlights its segment. An empty split renders a 1 px hairline track with 0 and a short caption.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Tap a category row to inspect a segment or read the complete table.

### Anatomy

Each row connects a segment to its share and amount.

## States

- Populated
- Loading
- Empty
- Error

## Keyboard

Tab reaches the View as table toggle button (J3Button's 2 px focus ring) and each category row button (1 px solid v5 focus ring 2 px outside its edge). ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home and End move focus across category rows with wrapping, highlighting the matching proportional bar segment; Enter and Space emit select with the focused item.

## Accessibility

Renders a framed allocation card on v5 canvas with a 1 px v5 control border, total J3Money header, a proportional bar on color.v5.track (A122(3)) with role img naming the breakdown count, and a role list of listitem-wrapped category row buttons showing dot, label, share percentage, and J3Money figure. Segment and dot colours accept only the six approved v1.38 role names (money-in, gold, violet, rose, accent, heading, also the default cycle order; no blue) and fall back to the cycle order for any other string so zero CSS colour injection is possible. Each allocation uses one currency (A150): mismatched items keep their own units, show an em dash for the total with the accessible name Mixed currencies, and trigger one development warning. Bar widths and shares use absolute magnitudes while totals and rows preserve signed amounts. View as table toggles to a semantic J3Table. Browser privacy masks figures and table amount cells. To omit the clear figures from HTTP markup, provide a request-scoped J3_PRIVACY_KEY set to true and use the same value for hydration. Loading renders a four-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; empty or all-zero items render the hairline empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

## Focus ring

- Each category row button: 1 px solid v5 focus red, 2 px outside its edge.
- The View as table toggle button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | No | `"Allocation"` | Heading for the content. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `items` | `readonly J3AllocationSplitItem[]` | No | — | Ordered entries to display. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3AllocationSplitItem` | Emits the chosen entry. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--color-v5-violet`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-panel-padding`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-2`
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
