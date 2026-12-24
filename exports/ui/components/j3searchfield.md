# @j3w1/ui 5.0.0-alpha.0 — J3SearchField

Theme 5.0.0-alpha.0 · Forms > Text entry

[Documentation](https://j3w1.github.io/theme/components/j3searchfield/)

Filter content as the query changes and keep a clear action nearby.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field, J3SearchField } from "@j3w1/ui";

const tokens = ["color.v5.active", "color.v5.edge", "color.v5.focus", "size.control-height"];
const query = ref("focus");
const searched = ref("");
const results = computed(() => tokens.filter(token => token.includes(query.value)));
</script>

<template>
  <!-- The label is read by screen readers; the lens and the placeholder show the purpose. -->
  <J3SearchField v-model="query" label="Search tokens" placeholder="Find a token" :count="results.length" @search="(value: string) => (searched = value)" />
  <!-- Inside a J3Field the field's visible label names the input; loading shows the 12 px arc. -->
  <J3Field label="Filter components">
    <J3SearchField model-value="table" :loading="searched === ''" />
  </J3Field>
</template>
```

## Usage

Enter submits the current query. Clearing returns focus to the input. Pass count only when the result set is known.

### Do and don't

- Do: Show the × clear button only when text is present and wire Esc to clear.
- Don't: Don’t use ellipsis placeholders or leave duplicate native browser clear buttons visible.

### On phones

Use the search key to submit or the adjacent clear control to reset.

### Anatomy

1. **Lens** sits inside the leading edge.
2. **Count reports** matches when available.
3. **Clear** appears when the field has text.

## States

- Empty
- With query
- Loading
- Disabled (38%)

## Keyboard

Tab reaches the input; a disabled field is skipped and a read-only one still takes focus. Typing edits the query and emits update:modelValue on every input. Enter emits search with the query. Escape from the input or Clear empties an editable query and returns focus to the input. When the query is empty, Escape passes on to an enclosing dialog. With a query, the next Tab stop is the clear ×, which empties the query and returns focus to the input on Enter, Space or a press.

## Accessibility

A J3TextField with search: the input keeps native typing, selection and autofill, with inputmode search and enterkeyhint search. label names it for screen readers only; inside a J3Field the field's label names it instead, through its for and the id the field gives (useId), the field's help or error line describes it, and the field's invalid, required and disabled reach the input. Without a label, an aria-label or aria-labelledby attribute, development builds warn. Its own error is shown under the box in v5 danger with the × hidden, announced (role alert), added to aria-describedby and sets aria-invalid. loading sets aria-busy on the box and updates a persistent status outside it with the text Checking. The decorative 12 px arc stops turning under reduced motion. count shows the number before the clear × and is read as the number and results ("12 results"). The clear × shows whenever there is a query that can change and is named Clear with the input's label, aria-label or aria-labelledby references. In forced colours the focused input frame uses Highlight. Every other attribute goes to the native input. The look is v1.38's final computed cascade measured in Chromium (field.look) on J3TextField's: the box at least 34 px tall, a 1 px v5 edge frame on the v5 canvas, its glyphs in v5 text; the 18 px lens 8 px inside the leading edge with 8 px to the query, and once the clear × shows 6 px inside with the query 8 px either side; the query in v5 heading at 11.5 px in tabular figures, the placeholder in v5 muted; the count in v5 subtle at 11 / 16 px, 2 px before and 4 px after it, 8 px from the query while the × shows; the clear × the 32 px trailing cell, a v5 icon glyph of 18 px, the v5 hover fill on hover, the v5 select fill and v5 heading while pressed, and a 1 px v5 focus ring 1 px inside on keyboard focus. Hover turns the frame v5 active unless disabled, and any focus inside the box, keyboard or pointer, does too, with no outline; invalid keeps it v5 active. Read-only shows the query in v5 muted. Disabled draws the v5 disabled-border frame on no fill at v5.state.disabled-opacity with the not-allowed cursor, and hover changes nothing. Selection follows the provider and defaults to on for content; the query stays selectable.

## Focus ring

- The input: no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer.
- The clear ×, while there is a query to clear: 1 px solid v5 focus red, 1 px inside its edge.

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
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `count` | `number` | No | — | Number of associated items. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` | Write the new value to modelValue. |
| `search` | `value: string` | Fires when the user requests search. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-heading`
- `--color-v5-icon`
- `--color-v5-subtle`
- `--color-v5-text`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`

## Related

- [J3TextField](https://j3w1.github.io/theme/components/j3textfield/)
- [J3Textarea](https://j3w1.github.io/theme/components/j3textarea/)
- [J3NumberField](https://j3w1.github.io/theme/components/j3numberfield/)
- [J3TagInput](https://j3w1.github.io/theme/components/j3taginput/)
- [J3InlineEdit](https://j3w1.github.io/theme/components/j3inlineedit/)
- [J3Checkbox](https://j3w1.github.io/theme/components/j3checkbox/)
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
