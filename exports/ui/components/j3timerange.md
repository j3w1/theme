# @j3w1/ui 5.0.0-alpha.0 — J3TimeRange

Theme 5.0.0-alpha.0 · Finance > Markets

[Documentation](https://j3w1.github.io/theme/components/j3timerange/)

Switch a chart or ledger window across standard finance periods in one compact segmented row.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3TimeRange } from "@j3w1/ui";

const selection = ref<string | number>("1M");
</script>

<template>
  <J3TimeRange v-model="selection" label="Time range" />
</template>
```

## Usage

Use arrow keys to move across periods. Selected chips take the wine fill without moving neighbours.

### Do and don't

- Do: Use arrow keys to move across periods. Selected chips take the wine fill without moving neighbours.
- Don't: Avoid using colour as the only indication of a change.

### On phones

Period options wrap below the heading on narrow cards.

### Anatomy

The wine segment marks the selected period. Custom opens the range supplied by the app.

## States

- Selected · 1M
- Custom selected
- Disabled (38%)

## Keyboard

The group is one tab stop: the chosen period, else the first enabled period. ArrowLeft, ArrowRight, ArrowUp and ArrowDown move selection and focus together, wrapping at either end; Home and End choose the first and last enabled period. Disabled periods and disabled groups are skipped. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the period segment, never after a mouse press.

## Accessibility

Compact segmented time-period radio group delegating to J3Segmented with standard finance defaults (1D, 7D, 1M, 3M, 6M, YTD, 1Y, All, Custom) or custom string, number, and option objects (supporting per-option disabled state, skipping sparse holes, and deduplicating options by value using the first-occurrence rule). Choosing Custom emits both update:modelValue and custom. Chosen period hover uses color.v5.on-hover and chosen press uses color.v5.on-press on both the sliding thumb and pre-thumb fallback; under forced-colors: active, enabled chosen periods force Highlight/HighlightText over hover, active, and selected states while disabled chosen periods render at full opacity in GrayText on Canvas with a 1 px GrayText border so disabled selection stays legible. Wraps into balanced rows on narrow widths and scrolls sideways on coarse pointers. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The group's one tab stop: the chosen period, else the first enabled period: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | `"1M"` | Parent value for modelValue. |
| `options` | `readonly J3SegmentedItem[]` | No | — | Selectable choices in display order. |
| `label` | `string` | No | `"Time range"` | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `custom` | — | Fires when the user requests custom. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-regular`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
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
