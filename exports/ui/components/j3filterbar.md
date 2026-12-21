# @j3w1/ui 5.0.0-alpha.0 — J3FilterBar

Theme 5.0.0-alpha.0 · Data display > Tables

[Documentation](https://j3w1.github.io/theme/components/j3filterbar/)

Combine a query with a quick filter without losing either.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3FilterBar } from "@j3w1/ui";

const query = ref("");
const active = ref<string | number | undefined>("All");
const filters = ["All", "Open", "Failed"];
</script>

<template>
  <J3FilterBar
    v-model="query"
    v-model:active="active"
    :filters="filters"
    label="Find a shipment"
    :count="12"
  />
</template>
```

## Usage

Model the query and the active filter separately. Clear resets both so the parent can show all records again.

### On phones

The query stays reachable while longer filter choices scroll independently.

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

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `modelValue` | `string` | No | — |
| `filters` | `readonly J3TabsItem[]` | No | — |
| `active` | `J3ChoiceValue` | No | — |
| `label` | `string` | No | — |
| `count` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `default` | — |
| `actions` | — |

| Event | Payload |
| --- | --- |
| `update:modelValue` | `value: string` |
| `update:active` | `value: J3ChoiceValue \| undefined` |
| `clear` | — |

## Tokens

- `--v5-size-gap`

## Related

- [J3Table](https://j3w1.github.io/theme/components/j3table/)
- [J3DataTable](https://j3w1.github.io/theme/components/j3datatable/)
