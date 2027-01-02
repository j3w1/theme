# @j3w1/ui 5.8.1 — J3Ledger

Theme 5.8.1 · Finance > Ledger

[Documentation](https://j3w1.github.io/theme/components/j3ledger/)

Group financial movements by day with sticky day totals, circular kind icons, evidence links and J3Status pills.

## Example

```vue
<script setup lang="ts">
import { J3Ledger, type J3LedgerEntry } from "@j3w1/ui";

const movements: readonly J3LedgerEntry[] = [
  { id: "mv-1", day: "Today · Dec 14", title: "Container deposit settlement", counterparty: "Bramblequay Freight Ltd", time: "14:08", kind: "out", amount: 18400, currency: "USD", status: "matched", statusLabel: "Matched · R12", evidence: "Wire #W12", evidenceHref: "#main", showCode: false },
  { id: "mv-2", day: "Today · Dec 14", title: "Inbound retail sweep", counterparty: "Larkspur Port Clearing", time: "11:42", kind: "in", amount: 26500, currency: "USD", status: "settled", statusLabel: "Settled", evidence: "Receipt #R09", evidenceHref: "#main", showCode: false },
  { id: "mv-3", day: "Today · Dec 14", title: "FX conversion USD → CNY", counterparty: "Alderstone Treasury Desk", time: "09:15", kind: "exchange", amount: 10000, currency: "USD", status: "pending", statusLabel: "Pending", initials: "MT", showCode: true },
  { id: "gap-1", kind: "gap", label: "Dec 11–13 · 3 days with no movements" },
  { id: "mv-4", day: "Dec 10", title: "Carton printing balance", counterparty: "Tallowbox Packaging Co", time: "17:20", kind: "out", amount: 4320.5, currency: "USD", status: "matched", statusLabel: "Matched", evidence: "Inv #SP-441", evidenceHref: "#main", showCode: false },
  { id: "mv-5", day: "Dec 10", title: "Customs brokerage hold", counterparty: "Pacific Basin Agency", time: "15:05", kind: "fee", amount: 640, currency: "USD", status: "declined", statusLabel: "Declined", initials: "PB", showCode: false },
  { id: "gap-2", kind: "gap", tone: "warn", days: 21 },
  { id: "mv-6", day: "Nov 18", title: "Distributor invoice settle", counterparty: "L. Morales · West Coast", time: "10:30", kind: "in", amount: 12950, currency: "USD", status: "settled", statusLabel: "Settled", initials: "LM", showCode: false },
];
</script>

<template>
  <J3Ledger :items="movements" currency="USD" grouped :height="320" />
</template>
```

## Usage

Pending and declined rows stay neutral with their glyph. Use gap entries for missing days: quiet for no movements, warn for days missing from the records.

### Do and don't

- Do: Pending and declined movements stay neutral with their status glyph. Keep currency codes in the header or only on mixed-currency rows.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Scroll the ledger under its day headers. Amounts move below long party names.

### Anatomy

Each day starts with a net amount. Rows show the party, evidence, signed value and settlement state.

## States

- Grouped by day
- Loading
- Empty
- Error

## Keyboard

Each movement row wrapper is a non-focusable listitem; interactive rows expose a named native select button (button.j3-ledger-select) with a 1 px solid v5 focus ring 2 px inside its edge that emits select on Enter or Space. Gap entries (kind: "gap") are non-focusable listitems and add no tab stop. Evidence links and buttons sit independently in Tab order (never nested inside the select button) with a 24 x 24 px hit area and a 1 px solid v5 focus ring 2 px outside their edge, and never trigger select: with an evidence listener Enter (or Space on a button) emits evidence, without one Enter opens the link; evidence with neither a listener nor an allowed address is no tab stop. When height is set and the list overflows, the J3ScrollArea viewport is a tab stop with J3ScrollArea's 3 px inset focus ring and scroll-padding-top so sticky day headers never cover focused controls on Tab or Shift+Tab.

## Accessibility

Renders a framed financial movement ledger with role list named by label (default "Ledger movements") and role listitem per movement or gap. Grouped mode renders sticky day headers on color.v5.canvas with color.v5.data-rule dividers and net day totals excluding declined rows; flat mode renders a single list. Gap entries ({ kind: "gap", label?, days?, tone?: "quiet" | "warn" }) render a full-width centred dashed break with no card and no amount column, placed between day groups outside day totals: quiet (default) uses color.v5.line rules and muted text (defaulting from days to "N days with no movements", singular for 1 day), while warn uses bold color.v5.gold text, matching gold dashed rules and a warning J3Icon (defaulting from days to "N days missing from the records", singular for 1 day), never colour alone. Pending and declined rows stay muted in color.v5.rose with neutral or disabled J3Money figures and explicit J3Status glyphs, never colour alone. Evidence is a link when evidenceHref passes row-url.ts, a button when only the evidence event is listened to, and plain text with no focus stop when there is neither; a refused URL counts as no address, and a link that opens a new tab says so. Loading renders three avatar J3Skeleton blocks with aria-busy; error delegates to J3ErrorState with Retry; empty renders the centred finance zero-state with a color.v5.data-rule hairline. Below 550 px container width, amounts and status pills reflow cleanly under the body column. Selection follows the provider and defaults to on for content.

## Focus ring

- Its scroll area's viewport, when height is set and the list scrolls (tabindex 0): J3ScrollArea's ring.
- Each movement row select button: 1 px solid v5 focus red, 2 px inside its edge.
- A movement's evidence (with an address or an evidence listener): 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3LedgerEntry[]` | No | — | Movement rows and optional gap dividers (`{ kind: "gap", label?, days?, tone?: "quiet" \| "warn" }`). With `days`, defaults to "N days with no movements" (`quiet`) or "N days missing from the records" (`warn`), singular for 1 day. |
| `currency` | `string` | No | `"USD"` | Currency code used for monetary values. |
| `grouped` | `boolean` | No | `true` | Group related entries together. |
| `label` | `string` | No | `"Ledger movements"` | Visible or accessible name of the control. |
| `height` | `number` | No | — | Height of the visible area in pixels. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `empty` | `string` | No | — | Message shown when there are no records. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `row: J3LedgerItem` | Emits the chosen entry. |
| `evidence` | `row: J3LedgerItem` | With a listener, a plain click on a row's evidence fires this and stays on the page (a link when evidenceHref is an allowed address, else a button); without one, an allowed evidenceHref is an ordinary link and any other evidence is plain text. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-gold`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-item-title`
- `--color-v5-line`
- `--color-v5-link`
- `--color-v5-money-label`
- `--color-v5-muted`
- `--color-v5-subtle`
- `--color-v5-text`
- `--hair`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-panel-padding`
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
