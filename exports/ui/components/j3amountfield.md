# @j3w1/ui 5.0.0-alpha.0 — J3AmountField

Theme 5.0.0-alpha.0 · Finance > Amounts

[Documentation](https://j3w1.github.io/theme/components/j3amountfield/)

Enter an amount, choose a currency or pick a preset.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3AmountField } from "@j3w1/ui";

const amount = ref(12500);
const currency = ref("USD");
</script>

<template>
  <J3AmountField
    v-model="amount"
    v-model:currency="currency"
    label="Transfer amount"
    :max="50000"
    :quick-amounts="[2500, 10000, 25000]"
    hint="Same-day settlement cut-off is 16:00."
  />
</template>
```

## Usage

Pasting formatted text such as "$12,500.00" strips symbols and commas cleanly. Keep validation messages below the field without moving neighbours.

### On phones

Enter a decimal amount using the numeric keyboard or tap a preset.

## States

- Editable · quick chips
- Invalid
- Disabled (38%)
- Loading

## Keyboard

Tab moves in source order through the optional Max shortcut button (J3Button's 1 px ring with a 2 px offset), the amount input (no outline; the 1 px box border turns v5 focus red on keyboard or pointer focus and resets on blur), the currency J3Select trigger when multiple currencies are configured (1 px ring with a 2 px offset), and each quick-amount preset button (J3Button's 1 px ring with a 2 px offset). Disabled controls are skipped; readonly keeps the input focusable and copyable while disabling the Max button, currency selector and preset chips.

## Accessibility

Builds on J3NumberField's live comma grouping (groupDraft with 2-decimal precision and caret preservation, including backspacing just after a comma) and shared field-control wiring (useFieldControl, isolating the internal J3Select from enclosing J3Field context via provideField(null) so IDs never collide). Inside a J3Field it drops its own label and takes the field's id, describedBy, invalid, required and disabled state; inside a disabled J3Fieldset all controls disable. Standalone, the bold 12 px label links to the input via for/id beside an optional Max shortcut button. The 34 px box sits on v5 canvas with a 1 px v5 edge border (v5 focus red on input focus, v5 accent when invalid), leading currency symbol and 15 / 20 px bold tabular-nums input (D-061 rem products, inputmode decimal), and either an 82 px J3Select (label visually hidden, accessible name preserved) when multiple currencies are listed or a fixed J3CurrencyCoin and code when one currency is given. If the selected currency is unavailable, the field displays the first allowed code and emits update:currency. Max rounds down to whole cents. Presets round to the nearest cent. The limit alert does not block native form submission, so validate the amount on submit. Pasted or dropped text replaces the amount. It is read in the kit’s format (1,234.56) with an optional leading minus, the currency’s mark and at most two decimal places. pasteLocale names one more format, such as de-DE for 1.234,56, and then the mark may also follow the amount; it has no fallback and changes neither typing nor display. Text with two possible readings, such as 1,234 from a de-DE source, is refused. The mark is the selected currency’s kit mark or its narrow Intl symbol. Negative amounts clamp to zero. Amounts must fit a safe integer in cents and round-trip through the numeric model without changing a cent. D-088 (A153): v1.38 mis-parses other formats silently; the kit refuses them. Dragging part of the amount within the field changes nothing. An invalid paste or drop preserves the draft, amount and currency and shows “Use digits like 1,234.56”, written in the pasteLocale format, until the next valid edit or a new amount from the parent. When a focused control is removed and nothing else takes focus, focus moves to the amount; an open currency list keeps focus on a remaining option. Quick-amount preset chips use secondary J3Buttons with aria-pressed (v5 select fill and bold v5 heading ink when active). Exceeding max or setting error renders a role alert message in v5 accent with a decorative × glyph and sets aria-invalid and aria-describedby; hint renders in v5 subtle when valid. disabled fades the field to 38 % opacity; loading sets aria-busy true and renders a two-line J3Skeleton. Selection follows the provider and defaults to on for content.

## Focus ring

- The Max shortcut button (when max is set): J3Button's ring.
- The amount input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The currency selector trigger (when multiple currencies are configured): 1 px solid v5 focus red, 2 px outside its edge.
- Each quick-amount preset button (when quickAmounts is set): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `number` | No | `0` |
| `currency` | `string` | No | `"USD"` |
| `currencies` | `readonly string[]` | No | — |
| `label` | `string` | No | `"Amount"` |
| `hint` | `string` | No | — |
| `error` | `string` | No | — |
| `max` | `number` | No | — |
| `quickAmounts` | `readonly number[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `readonly` | `boolean` | No | `false` |
| `required` | `boolean` | No | `false` |
| `pasteLocale` | `string` | No | — |
| `loading` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: number` |
| `update:currency` | `currency: string` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `focus` | — | `void` |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3Money](https://j3w1.github.io/theme/components/j3money/)
- [J3CurrencyCoin](https://j3w1.github.io/theme/components/j3currencycoin/)
- [J3BalanceHero](https://j3w1.github.io/theme/components/j3balancehero/)
