# @j3w1/ui 5.0.0-alpha.0 — J3TagInput

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3taginput/)

Collect a short list of unique labels in one input.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3TagInput } from "@j3w1/ui";

const labels = ref(["Review", "Draft"]);
const projectTags = ref(["tokens", "theme"]);
const suggestions = ["tokens", "tools", "theme", "Vue", "docs", "mobile"];
</script>

<template>
  <!-- Alone, the tag input draws its own label and optional filtered suggestions. -->
  <J3TagInput v-model="labels" label="Labels" placeholder="Add a label" :suggestions="suggestions" />
  <!-- Inside a J3Field, the field's label and help name and describe the input. -->
  <J3Field label="Project tags" hint="Press Enter or comma to add a label.">
    <J3TagInput v-model="projectTags" placeholder="Add a tag" />
  </J3Field>
</template>
```

## Usage

Enter or comma adds a trimmed label. Backspace on an empty draft removes the last one.

### Do and don't

- Do: Use J3TagInput for free-form labels; use J3Multiselect when options come from a fixed list.
- Don't: Don’t mix free-form tag entry with unlabelled icon-only remove buttons.

### On phones

Tags wrap above the input. Tap the remove control for an individual label.

### Anatomy

1. **Chips** hold individual values.
2. **Suggestions filter** as you type.
3. **Remove** acts on a single chip.

## States

- Empty
- Populated
- Disabled (38%)

## Keyboard

Tab moves through each removable tag's Remove button and then to the typing input; disabled and read-only fields hide remove buttons, and a disabled input is skipped. Enter or comma adds the trimmed draft (or the highlighted suggestion) when unique, clearing the draft. Backspace on an empty draft removes the last tag. When suggestions are provided, Arrow Down and Arrow Up open and cycle the listbox while keeping focus in the input, Enter picks the highlighted suggestion, and Escape closes the popup without clearing the draft. Composition events are ignored.

## Accessibility

Inside a J3Field the field's label names the input through its for and id, its help or error line describes it, and its invalid, required and disabled states reach the control while J3TagInput drops its own label. Alone, label names it; without a label, aria-label or aria-labelledby, development builds warn. Each tag renders as a J3Chip whose remove button is named Remove followed by the tag text and draws its 1 px solid v5 focus ring at 0 px offset on keyboard focus. When suggestions are supplied, the input acts as a combobox with aria-autocomplete list, aria-expanded, aria-controls and aria-activedescendant pointing to the active option in the attached Tag suggestions listbox. The box follows v1.38's field look: a 1 px v5 edge frame on v5 canvas with 2 by 6 px padding, 4 px row gap and 8 px column gap, turning v5 active red on focus or invalid with no outline; disabled dims the box to 38% with cursor not-allowed and hides remove buttons; read-only mutes input text and prevents edits. Errors appear under the box in v5 danger with role alert. Selection defaults to on for content.

## Focus ring

- Each tag's remove button (when populated and editable): 1 px solid v5 focus red, 0 px outside its edge.
- The input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `readonly string[]` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `suggestions` | `readonly string[]` | No | — | Optional list of strings. Type to filter or press Down to browse suggestions. Enter picks the current item. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `name` | `string` | No | — | Name that each tag submits under in a form. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `tags: string[]` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-backdrop`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-edge`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-check-slot`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
