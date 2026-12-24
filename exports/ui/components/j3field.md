# @j3w1/ui 5.0.0-alpha.0 — J3Field

Theme 5.0.0-alpha.0 · Forms > Form structure

[Documentation](https://j3w1.github.io/theme/components/j3field/)

Attach a visible label and help text to a custom control.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Field } from "@j3w1/ui";

const slug = ref("theme-renovation");
const error = computed(() => (/^[a-z0-9-]+$/.test(slug.value) ? "" : "Use lowercase letters, digits and hyphens."));
</script>

<template>
  <!-- The default slot gives the control its id and the wiring for the help or error line under it. -->
  <J3Field label="Task slug" required hint="Used in worktree paths and branch names." :error="error" :count="slug.length" :max="40">
    <template #default="{ id, describedBy, invalid, required, disabled }">
      <input :id="id" v-model="slug" :aria-describedby="describedBy" :aria-invalid="invalid" :required="required" :disabled="disabled" maxlength="40" />
    </template>
  </J3Field>
</template>
```

## Usage

Pass the scoped id and describedBy values to the input. An error replaces the hint.

### Do and don't

- Do: Keep help to one line and put specific fix instructions in error.
- Don't: Don’t hide errors in tooltips or use generic “Invalid”.

### On phones

The label, help and error stay beside their control in reading order.

### Anatomy

1. **Label** connects to the control by id.
2. **Hint** gives way to a validation message when the value is invalid.

## States

- With help
- Invalid
- Disabled (38%)

## Keyboard

The field adds no tab stop of its own; Tab reaches the control in its slot, which keeps its own keys. A disabled control is skipped. A press on the label focuses the control.

## Accessibility

The label names the control through its for and the id the default slot passes (scope.id, from useId, so server and client renders match); a control named by aria-labelledby takes scope.labelId. The line under the control describes it: bind scope.describedBy to aria-describedby, scope.invalid to aria-invalid, scope.required to required and scope.disabled to disabled. An error replaces the help, marks the control invalid and is announced (role alert); its × glyph is hidden, so the description is the message alone. required adds a red * after the label, hidden from assistive technology, so the control's own required state is what is announced. With max, the label row shows count / max at its right, announced politely, in danger red above max. A field component nested in the slot reads the same wiring without the slot. The layout is v1.38's final computed cascade, measured in Chromium: a grid with 4 px between the label row, the control and the line under it, at most 240 px wide; the label row 18 px with the label in v5 muted at 13 px (v5.type.font-panel) / 18 px; the help in v5 muted at 11 px (v5.type.font-caption) / 16 px; the error in v5 danger at 13 / 18 px; the * in v5 active; the counter in v5 muted at 11 / 16 px with tabular figures. Disabled (by the prop or an enclosing disabled J3Fieldset) leaves the label and help in their colours and tells the control, which draws its own 38 % fade. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | Yes | — | Visible or accessible name of the control. |
| `hint` | `string` | No | — | Help text below the control. |
| `error` | `string` | No | — | Display the supplied error message. |
| `required` | `boolean` | No | `false` | Identify the field as required. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `count` | `number` | No | — | Current length of the value. It shows beside the label as count / max when max is set. |
| `max` | `number` | No | — | Highest allowed length. It turns the counter on, and the counter turns red above it. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { id: string; labelId: string; describedBy: string \| undefined; invalid: boolean; required: boolean; disabled: boolean }` | Main content supplied by the caller. |

## Tokens

- `--color-v5-active`
- `--color-v5-danger`
- `--color-v5-muted`
- `--color-v5-text`
- `--v5-size-space-4`
- `--v5-size-space-8`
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
- [J3RadioGroup](https://j3w1.github.io/theme/components/j3radiogroup/)
