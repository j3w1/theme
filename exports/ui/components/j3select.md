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

### Do and don't

- Do: Use J3Select searchable with scoped swatch slots.
- Don't: Never emit a native HTML `<select>` (OS blue popup breaks theme).

### On phones

Choose from a bottom sheet. Longer lists include a search field.

## States

- Default
- Invalid
- Disabled (38%)

## Keyboard

Tab reaches the trigger. Up, Down, Enter or Space opens the list. Arrow keys wrap through enabled options. Home and End jump to the first and last. Type a prefix to move without choosing. Enter or Space chooses the focused option. Escape cancels. Both paths return focus to the trigger. In the filter, Down moves to the first enabled match and Enter chooses it.

## Accessibility

Use label or place the select in a J3Field. The trigger names the current choice and exposes aria-expanded and aria-controls for the open listbox. One enabled option takes Tab focus. The chosen option has aria-selected and a check. Options can be strings, numbers or objects. Supply a unique value, id or key and a label, title or name. The model receives the key before select emits the original item. Bind v-model:open to control the popup. A custom trigger gets open and toggle and must provide its own accessible name and expanded state. The option slot gets option, selected, query and highlight. The default trigger has a 2 px outside focus offset and options draw the ring 1 px inside. Disabled controls fade to 38%. Errors appear below the trigger and describe it. On phones the popover opens a bottom sheet with search for five or more options. Set searchable to show the filter for any list. The trigger and rows stay 24 px tall.

## Focus ring

- The listbox trigger: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SelectItem[]` | No | — |
| `modelValue` | `string \| number \| object` | No | — |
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
| `update:modelValue` | `value: string \| number \| object` |
| `select` | `option: J3SelectItem` |
| `update:open` | `open: boolean` |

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

- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
