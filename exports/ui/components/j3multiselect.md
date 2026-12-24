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

The model is an array. Each selection toggles membership. Press Escape to finish and return to the trigger.

### Styling hooks

It shares J3Select's density hooks and `data-j3-labelled` marker; once it holds chips, its frame keeps its full width.

### Do and don't

- Do: Keep the choices visible while the reader selects more topics.
- Don't: Avoid repeating the chosen topics below the field.

### On phones

Search in the sheet and tap several rows before dismissing it.

### Anatomy

1. **Trigger** holds the selected values.
2. **Remove** buttons act on individual chips.
3. **List** stays open for the next choice.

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

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SelectItem[]` | No | — | Selectable choices in display order. |
| `modelValue` | `readonly J3SelectValue[]` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `error` | `string` | No | — | Display the supplied error message. |
| `searchable` | `boolean` | No | `false` | Allow filtering the available choices. |
| `icon` | `string` | No | — | Registered icon name. |
| `variant` | `string` | No | — | Choose a visual treatment. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `trigger` | `scope: { open: boolean; toggle: () => void }` | Provide custom trigger content. |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: J3SelectValue[]` | Write the new value to modelValue. |
| `select` | `option: J3SelectItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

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

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)

## Change note

Added listbox type-ahead. Type a prefix to move focus without choosing. With search, printable keys edit the filter. Space on a row toggles it.
