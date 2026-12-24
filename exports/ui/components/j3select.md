# @j3w1/ui 5.0.0-alpha.0 — J3Select

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3select/)

Choose one option from a named list.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Select, type J3SelectOption } from "@j3w1/ui";

const supplier = ref(1);
const open = ref(false);
const options: J3SelectOption<number>[] = [
  { label: "Lin", value: 1 },
  { label: "Chen", value: 2, disabled: true },
  { label: "Yu", value: 3 },
];
</script>

<template>
  <J3Select v-model="supplier" v-model:open="open" label="Supplier" :options="options" searchable />
</template>
```

## Usage

Down opens the list. Navigate with the arrows, commit with Enter and close without changing the selection with Escape.

### Styling hooks

Density hooks for a parent short of room, each with its default when unset: `--j3-select-trigger-min-width` (112px, or 0 on the ghost variant), `--j3-select-trigger-max-width` (100%), `--j3-select-content-gap` (v5 space-8) and `--j3-select-value-max-width` (none) narrow the trigger, and the value ends in an ellipsis. `--j3-select-label-position` (static), `--j3-select-label-clip-path` (none), `--j3-select-label-width` (auto), `--j3-select-label-height` (auto) and `--j3-select-label-overflow` (visible) hide the label from sight when set together to absolute, inset(50%), 1px, 1px and hidden; the trigger keeps it in its name. J3AppBar sets them as it narrows, and J3Multiselect shares them. The root carries `data-j3-labelled` while it draws its own label, so a parent can make room for it.

### Do and don't

- Do: Use J3Select searchable with scoped swatch slots.
- Don't: Never emit a native HTML <select> (OS blue popup breaks theme).

### On phones

Choose from a bottom sheet. Longer lists include a search field.

### Anatomy

1. **Trigger** displays the selected value and an inset chevron.
2. **List** opens flush with the trigger and marks the current row with a check.
3. **Search** filters the options when `searchable` is enabled.

## States

- Default
- Invalid
- Disabled (38%)

## Keyboard

Tab reaches the trigger. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. In a list without search, type-ahead moves focus by prefix without choosing. Repeat an initial to cycle through matches. Enter chooses the focused option. In a list without search, Space also chooses it. In a searchable list, printable keys, Space included, move from a focused option to the filter and edit it. Down moves from the filter to the first enabled match. Enter chooses the focused option or the first enabled match from the filter. With no enabled match, Enter in the filter leaves the form unsubmitted. Choosing or pressing Escape returns focus to the trigger. In the filter of the phone sheet, Escape clears typed text first, and with the filter empty it closes the list.

## Accessibility

Use label or place the select in a J3Field. The trigger names the current choice and exposes aria-expanded and aria-controls for the open listbox or empty status. One enabled option takes Tab focus. Every option has a 16 px leading slot. The chosen option has aria-selected and a check. Only divider entries separate groups. Options can be strings, numbers or objects. For objects, supply a unique value, id or key and a label, title or name. You can omit the key when the display text is a valid model value. The model receives the key before select emits the original item. Bind v-model:open to control the popup. A custom trigger gets open and toggle and must provide its own accessible name and expanded state. The option slot gets option, selected, query and highlight. Hover brightens the trigger border and leaves the fill unchanged. The default trigger has a 2 px outside focus offset and options draw the ring 1 px inside. Disabled controls fade to 38%, or in forced colours use GrayText without fading. Errors appear below the trigger and describe it. On phones the popover opens a bottom sheet with search for five or more options. Set searchable to show the filter for any list. The trigger and rows stay 24 px tall.

## Focus ring

- The listbox trigger: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SelectItem[]` | No | — | Selectable choices in display order. |
| `modelValue` | `string \| number \| object` | No | — | Parent value for modelValue. |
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
| `update:modelValue` | `value: string \| number \| object` | Write the new value to modelValue. |
| `select` | `option: J3SelectItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-selected`
- `--color-v5-text`
- `--j3-select-content-gap`
- `--j3-select-label-clip-path`
- `--j3-select-label-height`
- `--j3-select-label-overflow`
- `--j3-select-label-position`
- `--j3-select-label-width`
- `--j3-select-trigger-max-width`
- `--j3-select-trigger-min-width`
- `--j3-select-value-max-width`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-16`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-ui`
- `--v5-type-mono`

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

Added listbox type-ahead so keyboard users can move to an option by typing its prefix without selecting it. In searchable lists, printable keys edit the filter.
