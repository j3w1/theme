# @j3w1/ui 5.0.0-alpha.0 — J3RadioGroup

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3radiogroup/)

Show all mutually exclusive choices together.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3RadioGroup, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

// The value is a J3ChoiceValue: an item's value, else its text.
const sort = ref<J3ChoiceValue>("Newest first");
// The error appears once a publish is attempted without a choice.
const publish = ref<J3ChoiceValue>();
const error = computed(() => (publish.value ? "" : "Choose when to publish."));
const layout = ref<J3ChoiceValue>("compact");
</script>

<template>
  <J3Stack>
    <J3RadioGroup
      v-model="sort"
      label="Sort order"
      :items="['Newest first', 'Oldest first', { label: 'Manual order (locked)', disabled: true }]"
      hint="Arrow keys move and choose. Tab leaves the group."
    />
    <!-- Inside a J3Field the field's label names the group and its line describes it. -->
    <J3Field label="Publish" :error="error" required>
      <J3RadioGroup v-model="publish" :items="[{ label: 'Release now', value: 'now' }, { label: 'Schedule for later', value: 'later' }]" />
    </J3Field>
    <J3RadioGroup
      v-model="layout"
      legend="Diff layout"
      orientation="horizontal"
      :items="[{ label: 'Compact', value: 'compact' }, { label: 'Split', value: 'split' }, { label: 'Raw', value: 'raw' }]"
    />
  </J3Stack>
</template>
```

## Usage

Arrow keys move and select. Tab leaves the whole group. Provide a short name for the group.

### Do and don't

- Do: Stack options vertically by default; keep labels short and parallel.
- Don't: Don’t use a horizontal row when labels wrap onto two lines or exceed four choices.

### On phones

Options wrap between labels so each choice stays together.

### Anatomy

1. **Legend** names the group.
2. **Dot** identifies the selected option.
3. **Focus** surrounds the active row.

## States

- Focus and error states
- Focus outline around the row
- Error state

## Keyboard

The group is one tab stop: the chosen option, else the first enabled one. The arrow keys choose the next or previous enabled option and move focus to it, wrapping at either end (Down and Right go forward, Up and Left back); Home and End choose the first and last. Disabled options are skipped; a disabled group has no tab stop. Tab leaves the group. A press chooses an option. Focus follows the option value through reordering. If that value disappears or becomes disabled, focus moves to the chosen enabled option or the first enabled one. Recovery leaves selection and any new focus outside the group alone.

## Accessibility

A fieldset named by its legend (legend, else label) around a radiogroup of buttons with role radio, each aria-checked true or false and named by its text or the item slot. The legend names the radiogroup. Without a legend, supply aria-label or aria-labelledby. The help or error line describes the group. An error adds a × line under the options, announced (role alert), and sets aria-invalid; its × is hidden. required sets aria-required. Inside a J3Field the group drops its legend and takes the field's id, its label as the name, its help or error line as the description, and its invalid, required and disabled state. Clicking the field label focuses the group’s Tab stop. A disabled group exposes aria-disabled and disables every option, including inside a disabled J3Fieldset. v-model sets the chosen value; a choice emits update:modelValue with the value and select with the item. The look is v1.38's final computed cascade, measured in Chromium: v5 text at 13 / 18 px; the legend in v5 muted at 12 / 18 px, 4 px above the rows; rows 24 px high on a single line at every text scale (growing by each extra line when a long label wraps so lines never overlap neighbours) with 4 px right padding (horizontal: one wrapping row with 16 px between options), each a 16 px round mark in a 1 px v5 control frame on the v5 canvas, 8 px before the label at 12 / 18 px; the chosen mark has a 2 px frame and an 8 px v5 control dot that grows in over v5.motion-fast (not under reduced motion); the help in v5 subtle at 11 / 16 px, 4 px under the rows. Invalid turns the legend and the line v5 danger and every mark's frame v5 active. Disabled fades a row to v5.state.disabled-opacity with a v5 disabled-border frame and no fill, with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 1 px around the whole row, never after a mouse press. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The group's one tab stop: the chosen row, else the first enabled row: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `items` | `readonly J3ChoiceItem[]` | No | — | Ordered entries to display. |
| `options` | `readonly J3ChoiceItem[]` | No | — | Selectable choices in display order. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `legend` | `string` | No | — | Visible name of the group. It takes the place of label. |
| `hint` | `string` | No | — | One line of guidance below the options. Error replaces it. |
| `error` | `string` | No | — | Display the supplied error message. |
| `orientation` | `"vertical" \| "horizontal"` | No | `"vertical"` | Vertical by default. Choose horizontal for a few short options. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ChoiceItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3ChoiceItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-muted`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
