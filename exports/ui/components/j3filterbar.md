# @j3w1/ui 5.8.1 — J3FilterBar

Theme 5.8.1 · Data display > Tables

[Documentation](https://j3w1.github.io/theme/components/j3filterbar/)

Combine search, quick filters and a single drill-down filter sheet.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3FilterBar } from "@j3w1/ui";

const query = ref("");
const active = ref<string | number | undefined>("All");
</script>

<template>
  <J3FilterBar v-model="query" v-model:active="active" :filters="['All', 'Open', 'Failed']" label="Find a shipment" />
</template>
```

## Usage

Model query, quick filter and sheet values separately. Reset restores default options; Done closes the sheet.

### Do and don't

- Do: Keep applied filters visible and easy to clear.
- Don't: Do not let a status replace the name of the record.

### On phones

Multi-choice filters open in one bottom sheet with in-sheet drill-down, Reset and Done.

### Anatomy

1. **Query and** choices narrow the current results.
2. **Clear** restores the full list.

## States

- The component has one state; the examples above show it.

## Keyboard

Tab moves from the J3SearchField input (and its clear × when a query is present) to the active J3Tabs quick-filter tab (arrow keys, Home and End move between enabled tabs), any controls in the default and actions slots, and the tertiary Clear button. Activating Clear resets the query to an empty string, resets active to the first filter key, and emits clear.

## Accessibility

Combines a J3SearchField (labelled by label, default "Search", with optional result count), an optional J3Tabs quick-filter strip named "Quick filters" when filters is non-empty, default and actions slots for caller controls, and a tertiary Clear J3Button in a wrapping flex row with v5 gap spacing. Query and active filter models stay independent so filtering by text and choosing a quick filter work together without resetting each other until Clear is activated. Selection follows the provider and defaults to on for content.

## Focus ring

- The search input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The active quick-filter tab stop (when filters are provided): 1 px solid v5 focus red, 3 px inside its edge.
- The Clear button: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `filters` | `readonly J3TabsItem[]` | No | — | Available filters or current filter values. |
| `active` | `J3ChoiceValue` | No | — | Current item or active state. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `count` | `number` | No | — | Number of associated items. |
| `options` | `readonly J3FilterBarOption[]` | No | — | Selectable choices in display order. |
| `values` | `J3FilterBarValues` | No | — | — |
| `sheetTitle` | `string` | No | — | — |
| `sheetTriggerLabel` | `string` | No | — | — |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:active` | `value: J3ChoiceValue \| undefined` | Write the new value to active. |
| `update:values` | `values: Record<string, J3ChoiceValue \| boolean>` | — |
| `clear` | — | Fires when the user requests clear. |
| `reset` | — | — |

## Tokens

- `--color-v5-heading`
- `--v5-size-gap`
- `--v5-size-space-4`

## Related

- [J3Badge](https://j3w1.github.io/theme/components/j3badge/)
- [J3Chip](https://j3w1.github.io/theme/components/j3chip/)
- [J3Status](https://j3w1.github.io/theme/components/j3status/)
- [J3Avatar](https://j3w1.github.io/theme/components/j3avatar/)
- [J3Stat](https://j3w1.github.io/theme/components/j3stat/)
- [J3StatList](https://j3w1.github.io/theme/components/j3statlist/)
- [J3List](https://j3w1.github.io/theme/components/j3list/)
- [J3ListRow](https://j3w1.github.io/theme/components/j3listrow/)
