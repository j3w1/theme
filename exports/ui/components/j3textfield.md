# @j3w1/ui 5.0.0-alpha.0 — J3TextField

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3textfield/)

Use a text field for a single line. Keep leading zeros in identifiers and use a number field for quantities.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3TextField } from "@j3w1/ui";

const repository = ref("theme");
const tag = ref("v5.0.0");
const error = computed(() => (/^[a-z0-9-]+$/.test(repository.value) ? "" : "Lowercase letters only."));
</script>

<template>
  <!-- Alone, the text field draws its own label and error line. -->
  <J3TextField v-model="repository" label="Repository" placeholder="name" :error="error" clearable />
  <!-- Inside a J3Field the field's label and help name and describe the input. -->
  <J3Field label="Release tag" hint="Pushed with the release." required>
    <J3TextField v-model="tag" :loading="tag.length > 0 && !tag.startsWith('v')" />
  </J3Field>
</template>
```

## Usage

Pair every text field with a visible label and pass external validation messages through error. Enable clearable when the user is likely to replace the value.

### Do and don't

- Do: Keep hover border-only and show actionable error text.
- Don't: Never fill text inputs on hover or rely on placeholder alone.

### On phones

The label stays above the field and the keyboard action follows the field type.

### Anatomy

1. **Label** identifies the input.
2. **Frame** changes colour on focus without changing width.
3. **Error** explains how to correct the value below the field.

## States

- Default
- Hover (border only)
- Focus
- Read-only
- Invalid
- Busy (inline ring)
- Disabled (38%)

## Keyboard

Tab reaches the input unless it is disabled. A read-only input still takes focus. By default, the control emits update:modelValue on input. Use v-model.lazy to wait for change, v-model.trim to remove surrounding whitespace, or v-model.trim.lazy for both. For reactive modifiers, use v-model with :model-modifiers="{ trim: true, lazy: defer }". The model is a string, so omit .number. With either modifier, blur shows the committed model value, even if the parent declined the edit. With clearable and editable text, the next Tab stop is the clear ×. Enter, Space or a press clears the draft and model immediately and returns focus to the input. Escape leaves the draft intact so an enclosing dialog can still close.

## Accessibility

Inside a J3Field the field's label names the input through its for and the id the field gives (useId, so server and client renders match), the field's help or error line describes it, and the field's invalid, required and disabled reach the input; the text field then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. The autocomplete, name and inputmode props go to the native input, along with attributes such as maxlength and a standalone id. The input keeps native typing, selection and autofill. Its type is text, email, url, tel, password or search. loading sets aria-busy on the box and shows the 12 px arc; under reduced motion it stops turning. The busy word is in a polite status message. Checked in the browser's accessibility tree, not with a screen reader. The clear × is named Clear and the label: alone its own label, inside a J3Field the field's label (aria-labelledby). One control per J3Field is the supported use; every field control inside a J3Field takes its wiring. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 muted at 11.5 px (v5.type.font-ui) / 18 px; the box 24 px tall (v5.size.control-height), a 1 px v5 edge frame on the v5 canvas, 8 px before the value and 6 px after, the value in v5 heading at 11.5 px in tabular figures, the placeholder in v5 muted. Hover turns the frame v5 control red, never a fill, except while read-only, invalid or disabled; any focus, keyboard or pointer, turns it v5 active red and draws no outline; invalid keeps it v5 active. Read-only shows the value in v5 muted. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. With clearable the box is at least 34 px and the clear × fills the 32 px trailing cell, a v5 icon glyph of 18 px with the v5 hover fill on hover, the v5 select fill while pressed, and a 1 px v5 focus ring 1 px inside on keyboard focus. Prefix and suffix sit outside the editable text, 8 px either side. Not ported here: v1.38's search and count props, which belong to J3SearchField. Selection follows the provider and defaults to on for content; the value stays selectable.

## Focus ring

- The input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The clear ×, while there is a value to clear: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Each edit emits update:modelValue with the new string. Use .trim to strip outer spaces. |
| `label` | `string` | No | — | Identifies the input even when it has a value. |
| `type` | `"text" \| "email" \| "url" \| "tel" \| "password" \| "search"` | No | `"text"` | Kind of text to enter. Phones choose their keyboard from it. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `readonly` | `boolean` | No | `false` | Allow focus and copying, with no edits. |
| `disabled` | `boolean` | No | `false` | Skip the field while the action is unavailable. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `clearable` | `boolean` | No | `false` | Offer a clear action when the value can change. |
| `loading` | `boolean` | No | `false` | Show a small arc while checking the input. |
| `error` | `string` | No | — | Attach an explanation with aria-describedby and set aria-invalid. |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — | Use .trim to send the value without outer spaces, or .lazy to send it on change instead of on each edit. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `name` | `string` | No | — | Name the value submits under in a form. |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — | Keyboard a phone shows when type does not choose the right one. |
| `selectable` | `boolean \| "all"` | No | — | Controls the label. Input values stay selectable. |

| Slot | Props | Description |
| --- | --- | --- |
| `prefix` | — | Add a unit or icon outside the editable value. |
| `suffix` | — | Add a unit or icon outside the editable value. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-icon`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-text`
- `--v5-motion-busy-turn`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-arc-size`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-option-inset`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
- [Forms](https://j3w1.github.io/theme/forms/)

## Change note

Use one labelled input. Pass external validation through error.
