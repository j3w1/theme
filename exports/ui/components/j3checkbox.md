# @j3w1/ui 5.0.0-alpha.0 — J3Checkbox

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3checkbox/)

Record one independent choice, or indicate a partial group selection.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Checkbox, J3Stack } from "@j3w1/ui";

// A group with an indeterminate parent: the parent is mixed while some, not all, children are checked.
const files = ["tokens.css", "tokens.resolved.json", "digests.json"];
const picked = ref([true, true, false]);
const count = computed(() => picked.value.filter(Boolean).length);
const all = computed(() => count.value === files.length);
const some = computed(() => count.value > 0 && !all.value);
function setAll(value: boolean): void {
  picked.value = files.map(() => value || some.value);
}
const accepted = ref(false);
const submitted = ref(false);
</script>

<template>
  <J3Stack>
    <J3Checkbox :model-value="all" :indeterminate="some" :label="`All exports (${count} of ${files.length})`" @update:model-value="setAll" />
    <J3Checkbox v-for="(file, index) in files" :key="file" v-model="picked[index]" :label="file" style="margin-inline-start: 20px" />
    <!-- The error appears after a submit and pulses the box once. -->
    <J3Checkbox v-model="accepted" label="Accept release checklist" :error="submitted && !accepted ? 'Confirm the checklist before publishing.' : ''" />
    <J3Button variant="primary" @click="submitted = true">Publish</J3Button>
  </J3Stack>
</template>
```

## Usage

Space toggles the choice. Set indeterminate when only some children are checked. Explain a required correction in text.

### Do and don't

- Do: Use checkboxes for independent yes/no options and pair invalid state with a short × message.
- Don't: Don’t use checkboxes for mutually exclusive choices (use J3RadioGroup) or instant system toggles (use J3Switch).

### On phones

Tap the whole labelled row to change its value.

### Anatomy

1. **Box** marks a selected or mixed state.
2. **Label** and box share a single focus target.
3. **Error text** identifies an invalid choice.

## States

- States (disabled 38% & invalid with submit halo pulse)
- Focus around row
- Disabled off (38%)
- Disabled on (38%)
- Accept release checklist

## Keyboard

The checkbox is one tab stop. Space or Enter toggles it, emitting update:modelValue with the opposite of its value; bound with v-model the parent's value decides, and unbound the box keeps its own state, as defineModel does. A mixed box becomes checked when the parent sets modelValue true and clears indeterminate. A disabled checkbox is skipped. A readonly checkbox stays a tab stop and ignores the keys.

## Accessibility

A button with role checkbox: aria-checked is true, false or mixed (indeterminate), named by its label or default slot. Class and style stay on the root; every other attribute goes to the checkbox button, so a box with no label is named by an aria-label or aria-labelledby attribute. error adds a × line under the row, announced (role alert), that describes the box, and sets aria-invalid; its × is hidden. readonly sets aria-readonly and required sets aria-required. Inside a J3Field the box takes the field's id (so the field label names it), its help or error line as the description, and its invalid, required and disabled state; with its own label too, it is named by the field label and then its own. Inside a disabled J3Fieldset it is disabled. The look is v1.38's final computed cascade, measured in Chromium: a 24 px row with 4 px right padding, a 16 px square box in a 1 px v5 control frame on the v5 canvas, 8 px before the label in v5 text at 12 / 18 px; checked and mixed fill the box v5 primary with a 2 px v5 bright tick or bar in a 14 px mark that grows in over v5.motion-fast; invalid turns the label v5 danger and the box v5 active on the v5 track fill with a 2 px v5 active halo at 25 %, which pulses once to 4 px v5 accent at 40 % over v5.motion-slow as the state appears (the submit pulse) and never under reduced motion; the error line in v5 danger at 11.5 / 18 px, 4 px under the row. Disabled fades the row to v5.state.disabled-opacity with a v5 disabled-border frame and no fill, with the not-allowed cursor and no hover change. Keyboard focus draws the 1 px solid v5 focus ring 1 px around the whole row, never after a mouse press. Under forced colours the frame, the tick and the bar take the system colours, so on, off and mixed stay apart. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The row's button: the box and its label: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `boolean` | No | `false` | Parent value for modelValue. |
| `indeterminate` | `boolean` | No | `false` | Show a partial selection or unknown progress. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `readonly` | `boolean` | No | `false` | Allow reading and selection without edits. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` | Write the new value to modelValue. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-primary`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-motion-slow`
- `--v5-size-control-height`
- `--v5-size-hair`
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
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
- [J3Switch](https://j3w1.github.io/theme/components/j3switch/)
