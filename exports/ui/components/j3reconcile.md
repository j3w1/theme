# @j3w1/ui 5.0.0-alpha.0 — J3Reconcile

Theme 5.0.0-alpha.0 · Finance > Ledger

[Documentation](https://j3w1.github.io/theme/components/j3reconcile/)

Compare an outgoing wire and counterpart receipt side by side with a link line and explicit status glyph.

## Example

```vue
<script lang="ts">
import type { J3ReconcileRecord } from "@j3w1/ui";

export const wire: J3ReconcileRecord = {
  kind: "Wire W12",
  ref: "MT103-8821",
  title: "Bramblequay deposit wire",
  party: "Alderstone Sample Bank · •••• 4812",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};

export const receipt: J3ReconcileRecord = {
  kind: "Receipt R12",
  ref: "RCPT-4409",
  title: "Bramblequay incoming credit",
  party: "Coralbay Sample Bank · •••• 9034",
  date: "Dec 14",
  amount: 18400,
  currency: "USD",
};
</script>

<script setup lang="ts">
import { J3Reconcile } from "@j3w1/ui";
</script>

<template>
  <J3Reconcile
    :left="wire"
    :right="receipt"
    state="matched"
    note="Exact amount and reference verified across both statements."
  />
</template>
```

## Usage

Never rely on colour alone: pair matched ✓, partial ◐, awaiting ○ and unmatched ✕ glyphs with clear variance figures.

### Do and don't

- Do: Never rely on colour alone: pair matched ✓, partial ◐, awaiting ○ and unmatched ✕ glyphs with clear variance figures.
- Don't: Avoid using colour as the only indication of a change.

### On phones

The two records stack around their match state and variance.

### Anatomy

The centre shows the match state and any difference between the wire and receipt.

## States

- Matched ✓
- Partial ◐
- Awaiting ○
- Unmatched ✕
- Loading
- Error

## Keyboard

Tab moves across the footer action buttons (Unlink, Resolve, Confirm match, Find match) in source order; Enter and Space activate the focused J3Button. Secondary and tertiary buttons draw J3Button's 2 px focus ring and primary buttons draw a 1 px focus ring.

## Accessibility

Compares outgoing wire and counterpart receipt side cards in a three-column grid around a central status bridge that pairs explicit glyphs (✓ matched, ◐ partial, ○ awaiting, ✕ unmatched) with J3Status (role status) and signed variance J3Money when same-currency amounts differ, never relying on colour alone. Missing records render an explicit placeholder card. State-tinted link lines mix approved v5 roles against color.v5.canvas with zero literal colours; sibling rows separate with color.v5.data-rule (D-073) and the footer separates with color.v5.hairline (D-048). Loading renders a three-line J3Skeleton with aria-busy; error delegates to J3ErrorState with Retry; when both sides are absent, renders the centred finance empty state. Below 720 px viewport or 550 px container width, the two cards stack vertically around the status bridge. Selection follows the provider and defaults to on for content.

## Focus ring

- Secondary or tertiary action button (Resolve, Unlink): J3Button's ring.
- Primary action button (Confirm match, Find match): 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `left` | `J3ReconcileRecord \| null` | No | — | Source record to reconcile. |
| `right` | `J3ReconcileRecord \| null` | No | — | Counterpart record to reconcile. |
| `state` | `"matched" \| "partial" \| "awaiting" \| "unmatched"` | No | `"matched"` | Current interaction or workflow state. |
| `note` | `string` | No | — | Supporting note shown with the value. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `confirm` | — | Fires when the user requests confirm. |
| `unlink` | — | Fires when the user requests unlink. |
| `resolve` | — | Fires when the user requests resolve. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-gold`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-money-label`
- `--color-v5-subtle`
- `--color-v5-text`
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
- `--v5-type-leading-reading`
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
