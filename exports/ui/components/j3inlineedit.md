# @j3w1/ui 5.0.0-alpha.0 — J3InlineEdit

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3inlineedit/)

Edit a single value in place while preserving its origin.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3InlineEdit } from "@j3w1/ui";

const name = ref("Release");
const branch = ref("main");
</script>

<template>
  <!-- Alone with origin chip, required validation and a character limit. -->
  <J3InlineEdit v-model="name" label="Product name" origin="Agent guess" :max-length="24" required />
  <!-- Inside a J3Field, the field's label and help wire directly to the control. -->
  <J3Field label="Release branch" hint="Press Enter to save or Escape to revert.">
    <J3InlineEdit v-model="branch" required />
  </J3Field>
</template>
```

## Usage

Enter commits a valid change and Escape restores the original. Too-long and required values stay in edit mode.

### Do and don't

- Do: Keep read and edit modes the exact same 24 px height so table rows stay rock-steady.
- Don't: Don’t use inline edit for multi-field validation forms (use J3Fieldset or J3Dialog).

### On phones

Enter the value with the on-screen keyboard. Save and cancel stay separate.

### Anatomy

1. **Value** opens a single field in place.
2. **Save** commits the draft. Cancel restores the value.

## States

- Read (click to edit)
- Editing (Enter / Esc)
- Disabled (38%)

## Keyboard

In read mode, Tab reaches the edit trigger button and Enter or Space opens edit mode, focusing the input. In edit mode, Tab moves from the input to Save and Cancel; blurring the input keeps edit mode open so Save and Cancel stay reachable. Enter commits a valid change and returns focus to the trigger; Escape discards the draft, emits cancel and returns focus to the trigger. Invalid drafts (empty when required, or exceeding maxLength) stay in edit mode on Enter and disable Save. Composition events are ignored.

## Accessibility

Inside a J3Field the control takes the field's id, description, invalid, required and disabled state in both read and edit modes and drops its own edit-mode label. Alone, label names the edit input; optional origin renders a J3Chip wrapped in a J3Tooltip showing the full origin text. Read mode renders a 24 px tertiary J3Button with an edit icon (subtle v5 line border on hover, 38% fade when disabled or read-only). Edit mode composes J3TextField with primary Save and secondary Cancel J3Buttons on a 24 px grid row with 8 px gaps, wrapping Save and Cancel below the input below 380 px. Bind v-model:editing to control edit mode externally. Selection defaults to on for content.

## Focus ring

- The read-mode edit trigger: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `origin` | `string` | No | — | Where the value comes from. It shows as a chip beside the value, with the full text in a tooltip. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `maxLength` | `number` | No | — | Maximum length of the entered text. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `error` | `string` | No | — | Display the supplied error message. |
| `editing` | `boolean` | No | — | Control edit mode from the parent. Left unset, the component keeps its own state. |
| `name` | `string` | No | — | Name the value submits under in a form. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `update:editing` | `editing: boolean` | Write the new value to editing. |
| `save` | `value: string` | Fires when the user requests save. |
| `cancel` | — | Fires when the user requests cancel. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-danger`
- `--color-v5-heading`
- `--color-v5-line`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
