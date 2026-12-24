# @j3w1/ui 5.0.0-alpha.0 — J3Textarea

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3textarea/)

Collect a multi-line note with a bounded reading area.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Textarea } from "@j3w1/ui";

const notes = ref("Plain notes.");
const summary = ref("");
const sent = ref("");
</script>

<template>
  <!-- Three lines show; longer text scrolls inside. Control or Command plus Enter submits. -->
  <J3Textarea v-model="notes" label="Notes" :rows="3" :max-length="500" @submit="sent = $event" />
  <J3Field label="Release summary" :error="summary ? '' : 'Summary required.'">
    <J3Textarea v-model="summary" placeholder="What changed and why" />
  </J3Field>
</template>
```

## Usage

Enter inserts a line. Control or Command plus Enter emits submit. A read-only note still permits copying.

### Do and don't

- Do: Enable auto-grow with a sensible maxRows cap and compact overlay scroll.
- Don't: Don’t render a thick native scrollbar inside a compact textarea.

### On phones

Use the return key for line breaks and swipe inside longer drafts.

### Anatomy

1. **Rows** set the visible height.
2. **Text** wraps inside the frame and scrolls when it needs more room.

## States

- Default
- Focus
- Read-only
- Invalid
- Disabled (38%)

## Keyboard

Tab reaches the textarea unless it is disabled. A read-only textarea still takes focus. Enter inserts a line. Control or Command plus Enter emits submit with the current text, trimmed if requested, without committing a lazy draft. The shortcut is ignored during composition. By default, the control emits update:modelValue on input. Use v-model.lazy to wait for change, v-model.trim to remove surrounding whitespace, or v-model.trim.lazy for both. For reactive modifiers, use v-model with :model-modifiers="{ trim: true, lazy: defer }". The model is a string, so omit .number. With either modifier, blur shows the committed model value, even if the parent declined the edit.

## Accessibility

Inside a J3Field the field's label names the textarea, its help or error line describes it, and its invalid, required and disabled reach the textarea, which then draws no label of its own. Alone, label names it; without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. The autocomplete, name and inputmode props and other attributes go to the native textarea. The look is v1.38's final computed cascade measured in Chromium (field.look): a grid with 4 px between the label and the box, the label in v5 bright at 11.5 px (v5.type.font-ui) with v5.type.leading-ui; a 1 px v5 edge frame on the v5 canvas around exactly rows lines (rows × 18 px + 8 px, default 3, so 62 px) of 12 / 18 px text in v5 heading, 4 px above and below, 8 px before and 16 px after. Text wraps; longer text scrolls inside under the kit's own bar (v-j3-scroll), never a native bar or a resize grip, and the textarea stays the only tab stop. There is no hover change; any focus turns the frame v5 active red with no outline; invalid keeps it v5 active. Read-only shows the text in v5 muted on no fill. Disabled fades the box to v5.state.disabled-opacity, keeps its frame and shows the not-allowed cursor. The placeholder is v5 muted. maxLength limits the characters natively; lang sets the text's language. Not in v1.38 and not here: auto-grow. Selection follows the provider and defaults to on for content; the text stays selectable.

## Focus ring

- The textarea: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `placeholder` | `string` | No | — | Hint shown while the input is empty. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `rows` | `number` | No | `3` | Rows of content to show. |
| `maxLength` | `number` | No | — | Maximum length of the entered text. |
| `lang` | `string` | No | — | Language of the supplied content. |
| `modelModifiers` | `{ trim?: boolean; lazy?: boolean }` | No | — | Use .trim to send the value without outer spaces, or .lazy to send it on change instead of on each edit. |
| `autocomplete` | `string` | No | — | Autofill hint for the browser, such as username or off. |
| `name` | `string` | No | — | Name the value submits under in a form. |
| `inputmode` | `"none" \| "text" \| "decimal" \| "numeric" \| "tel" \| "search" \| "email" \| "url"` | No | — | Keyboard a phone shows when the default one does not fit. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `submit` | `value: string` | Fires when the user requests submit. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-danger`
- `--color-v5-edge`
- `--color-v5-heading`
- `--color-v5-muted`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
- `--v5-type-mono`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3SearchField](https://j3w1.github.io/theme/components/j3searchfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
