# @j3w1/ui 5.0.0-alpha.0 — J3Multiselect

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3multiselect/)

Pick several keys while the list remains open.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Multiselect, J3Stack } from "@j3w1/ui";

const topics = ref(["Releases", "Components"]);
</script>

<template>
  <J3Stack style="max-width: 300px">
    <J3Multiselect v-model="topics" label="Topics" :options="['Releases', 'Components', 'Guides', 'App themes']" searchable />
  </J3Stack>
</template>
```

## Usage

The model is an array. Each selection toggles membership. Press Escape to finish and return to the trigger. It shares J3Select's density hooks and `data-j3-labelled` marker; once it holds chips, its frame keeps its full width.

### Do and don't

- Do: Give each option a unique key and a short label so selected chips stay readable.
- Don't: Use a native multiple select for a searchable list.

### On phones

Search in the sheet and tap several rows before dismissing it.

## States

- Empty
- Selected
- Disabled (38%)

## Keyboard

Tab reaches the trigger and the remove buttons. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. Enter and Space toggle the focused row and leave the list open. Without search, type-ahead moves focus by prefix. Repeat an initial to cycle through matches. With search, other printable keys move from a focused option to the filter and edit it. In the filter, Down focuses the first enabled match and Enter toggles it. Escape returns focus to the trigger. In the filter of the phone sheet, Escape clears typed text first, and with the filter empty it closes the list.

## Accessibility

Use label or a J3Field. Bind v-model to an array of keys. Each option is a string, number or object with a unique value, id or key and a label, title or name. Text is the fallback key. The trigger announces the selected count and exposes aria-expanded and aria-controls. The listbox has aria-multiselectable and each option exposes aria-selected and a 16 px checkbox. Only divider entries separate groups. A toggle emits the new array before select emits the original option. Each J3Chip removes one value. Clear removes all values, including hidden matches. Neither action emits select. Set searchable for a filter and Clear. On phones the bottom sheet adds search for five or more options. Rows remain 24 px tall. Hover brightens the field border and leaves the fill unchanged. Disabled controls fade to 38%, or in forced colours use GrayText without fading while no option is chosen. Bind v-model:open for a controlled list. A trigger slot receives open and toggle and supplies its own accessible name and state. The option slot receives option, selected, query and highlight.

## Focus ring

- The multiple selection trigger: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SelectItem[]` | No | — |
| `modelValue` | `readonly J3SelectValue[]` | No | — |
| `disabled` | `boolean` | No | `false` |
| `placeholder` | `string` | No | — |
| `error` | `string` | No | — |
| `searchable` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `variant` | `string` | No | — |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: J3SelectValue[]` |
| `select` | `option: J3SelectItem` |
| `update:open` | `open: boolean` |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-primary`
- `--color-v5-rose`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`

## Related

- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)

## Change note

Added listbox type-ahead. Type a prefix to move focus without choosing. With search, printable keys edit the filter. Space on a row toggles it.
