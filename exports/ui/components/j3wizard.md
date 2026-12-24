# @j3w1/ui 5.0.0-alpha.0 — J3Wizard

Theme 5.0.0-alpha.0 · Forms > Form structure

[Documentation](https://j3w1.github.io/theme/components/j3wizard/)

Break a sequential task into a small number of named steps.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox, J3Stack, J3Wizard } from "@j3w1/ui";

const step = ref(1);
const titles = ["Choose tokens", "Verify clean install", "Publish"];
const axeCheck = ref(true);
const message = ref("");
</script>

<template>
  <J3Wizard v-model="step" :steps="['Tokens', 'Verify', 'Publish']" @finish="message = 'Simulation complete'">
    <template #default="{ index }">
      <J3Stack :gap="8">
        <strong>Step {{ index + 1 }}: {{ titles[index] }}</strong>
        <template v-if="index === 1">
          <span>Confirm tarball checksum and zero banned elements before publishing.</span>
          <J3Checkbox v-model="axeCheck" label="Run Playwright axe check" />
        </template>
        <small v-if="message" role="status">{{ message }}</small>
      </J3Stack>
    </template>
    <template #actions>
      <J3Button @click="message = 'Draft saved locally'">Save draft</J3Button>
    </template>
  </J3Wizard>
</template>
```

## Usage

The model is a zero-based step index. Next advances one step. The final action emits finish so the parent can validate and save.

### Do and don't

- Do: Keep wizards to 3–6 clear steps and preserve inputs with KeepAlive.
- Don't: Don’t drop user inputs when clicking Back.

### On phones

Complete one step at a time. Navigation controls stay within the current column.

### Anatomy

1. **Step indicator** marks progress.
2. **Current step** holds the editable fields.
3. **Actions** move back or continue.

## States

- Step 1 (Back disabled)
- Busy Next (12 px arc)
- Final step

## Keyboard

Tab moves through the step content, Back when enabled, any extra actions and Next or Finish. Enter and Space activate the focused button. Focus stays on the button while it remains enabled. If it becomes disabled, focus moves to an available action or, if none is available, to the step content. Back has a 2 px focus offset, the primary action 1 px, and the step body fallback 1 px inside its edge (tabindex -1, out of Tab order), all with a 1 px solid v5 focus ring on keyboard focus only (Highlight under forced colours).

## Accessibility

Name the section with aria-label or aria-labelledby. The ordered list marks the current step with aria-current=step and a solid dot, completed steps with a check and hidden done text, and future steps with an open circle. Separate polite live regions announce the step number, total and name, and the busy action. Supply the required steps prop as an array of strings, numbers or objects with label, title or name. Bind the zero-based index with v-model. The default slot receives the index and original step. An empty list or invalid index leaves no current step and disables both navigation buttons. The slot then receives index -1 and step undefined. Use the actions slot before the primary button. Back is disabled on the first step. disabled blocks only the forward action. busy disables Back and keeps the primary action focused with aria-busy, aria-disabled and a 12 px arc. Finish emits finish without changing the index. The 520 px maximum width frame has a 1 px v5 line on canvas, 13 px text on an 18 px line, 10 by 12 px list padding, 8 px gaps, 12 px body padding and 8 by 12 px action padding. Selection defaults to on for content.

## Focus ring

- Back: 1 px solid v5 focus red, 2 px outside its edge.
- Next or Finish: 1 px solid v5 focus red, 1 px outside its edge.
- The step body, focused when all actions become disabled (tabindex -1, out of Tab order): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `steps` | `readonly J3WizardStep[]` | Yes | — | Ordered stages of the workflow. |
| `modelValue` | `number` | No | `0` | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Block the Next and Finish button. Back still works. |
| `busy` | `boolean` | No | `false` | Show progress and ignore repeated actions. |
| `backLabel` | `string` | No | `"Back"` | Text of the Back button. |
| `nextLabel` | `string` | No | `"Next"` | Text of the Next button. |
| `finishLabel` | `string` | No | `"Finish"` | Text of the forward button on the last step. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { index: number; step: J3WizardStep \| undefined }` | Main content supplied by the caller. |
| `actions` | — | Provide custom actions content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `index: number` | Write the new value to modelValue. |
| `finish` | — | Fires when the user requests finish. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-money-in`
- `--color-v5-muted`
- `--color-v5-text`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-24`
- `--v5-size-space-8`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-ui`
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
