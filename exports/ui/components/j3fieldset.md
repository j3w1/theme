# @j3w1/ui 5.0.0-alpha.0 — J3Fieldset

Theme 5.0.0-alpha.0 · Forms > Form structure

[Documentation](https://j3w1.github.io/theme/components/j3fieldset/)

Group related inputs under one shared legend.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Field, J3Fieldset } from "@j3w1/ui";

const locked = ref(false);
const tag = ref("v5.0.0");
</script>

<template>
  <!-- Disabling the fieldset disables every control inside and tells each J3Field. -->
  <J3Fieldset legend="Release target" :disabled="locked">
    <J3Field label="Tag" hint="Pushed with the release.">
      <template #default="{ id, describedBy, disabled }">
        <input :id="id" v-model="tag" :aria-describedby="describedBy" :disabled="disabled" />
      </template>
    </J3Field>
  </J3Fieldset>
  <J3Button @click="locked = !locked">{{ locked ? "Unlock" : "Lock" }} the release</J3Button>
</template>
```

## Usage

Disabling the group prevents editing all its fields. The legend supplies context for each label.

### Do and don't

- Do: Use one fieldset per logical section (for example date range or credentials).
- Don't: Don’t nest 4+ fieldsets deep; flatten into separate sections.

### On phones

The legend stays above the group and the fields stack on narrow screens.

### Anatomy

1. **Legend** groups related fields.
2. **Body** keeps each label with its control.

## States

- Enabled
- Disabled (38%)

## Keyboard

The fieldset adds no tab stop; Tab moves through its controls in source order. While disabled every control inside is disabled natively and skipped.

## Accessibility

A native fieldset named by its legend, so assistive technology announces the group with each control. disabled disables every form control inside natively and tells each J3Field inside, so its slot's disabled is true. The look is v1.38's final computed cascade, measured in Chromium: a grid with 12 px between children, 12 px top and bottom and 14 px side padding, a 1 px v5 line frame on the v5 canvas, square corners; the legend in the top border at 12 px bold in v5 heading with 4 px either side; disabled turns the frame to the v5 disabled border and fades the legend to v5.state.disabled-opacity, while each control draws its own disabled look. Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `legend` | `string` | Yes | — | Labelled key for the displayed series. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-disabled-border`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-state-disabled-opacity`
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
