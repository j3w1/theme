# @j3w1/ui 5.0.0-alpha.0 — J3Segmented

Theme 5.0.0-alpha.0 · Forms > Choices

[Documentation](https://j3w1.github.io/theme/components/j3segmented/)

Switch between a small set of mutually exclusive views.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Field, J3Segmented, J3Stack, type J3ChoiceValue } from "@j3w1/ui";

// The value is a J3ChoiceValue: an item's value, else its text.
const view = ref<J3ChoiceValue>("Compact");
const filter = ref<J3ChoiceValue>("open");
</script>

<template>
  <J3Stack>
    <J3Segmented v-model="view" label="View" :items="['Compact', 'Wide', 'List']" />
    <!-- Counts follow the label; a disabled segment is skipped by the arrow keys. Inside a J3Field the field's label names it. -->
    <J3Field label="Issues" hint="Archived issues are read-only.">
      <J3Segmented
        v-model="filter"
        :items="[{ label: 'Open', value: 'open', count: 12 }, { label: 'Closed', value: 'closed', count: 1480 }, { label: 'Archived', value: 'archived', disabled: true }]"
      />
    </J3Field>
  </J3Stack>
</template>
```

## Usage

Use the arrow keys to change views. Keep each label short.

### Do and don't

- Do: Keep labels 1–2 words so options stay balanced.
- Don't: Don’t cram 8+ long sentences into a segmented control; use J3Select.

### On phones

Keep options together and wrap between choices when space runs out.

### Anatomy

1. **Group** uses a soft red frame and inset dividers.
2. **Selection** moves a wine fill under the active label and sets it in bold.

## States

- Default
- Disabled option (38%)
- Disabled group

## Keyboard

The group is one tab stop: the chosen segment, else the first enabled one. The arrow keys choose the next or previous enabled segment and move focus to it, wrapping at either end; Home and End choose the first and last. Disabled segments are skipped; a disabled group has no tab stop. Tab leaves the group. A press chooses a segment. Focus follows the segment value through reordering. If that value disappears or becomes disabled, focus moves to the chosen enabled segment or the first enabled one. Recovery leaves selection and any new focus outside the group alone.

## Accessibility

A radiogroup named by label, aria-label or aria-labelledby. Each button has role radio, aria-checked true or false and a name from its text and count. Inside a J3Field it takes the field's id, its label as the name (aria-labelledby), its help or error line as the description, and its invalid (aria-invalid), required (aria-required) and disabled state. Clicking the field label focuses the group’s Tab stop. An invalid field turns the frame v5 active. A disabled group exposes aria-disabled and disables every segment, including inside a disabled J3Fieldset. v-model sets the chosen value; a choice emits update:modelValue with the value. The look is v1.38's final computed cascade, measured in Chromium: a fixed 24 px row in a 1 px v5 structure frame on the v5 canvas with 22 px nowrap segments at every text scale (auto height from a 22 px minimum only when wrapped), with 8 px side padding and the label centred at 11.5 / 22 px in v5 muted, each reserving its bold width; the chosen segment on one v5 select thumb that slides between segments over v5.motion-regular (not under reduced motion), in v5 heading at 700. A slight v5 structure hairline, inset to 60 % of the height with a 12 % to 88 % gradient, divides resting neighbours and hides beside a chosen, hovered or pressed segment. Hover on another segment fills it v5 selected with v5 bright text (hover pointers only), and a press fills it v5 select; hover and press deepen the thumb (v1.38's wine-425 and wine-375, drawn with the v5 roles that hold those values). Disabled fades a segment to v5.state.disabled-opacity with the not-allowed cursor and no hover change; a disabled chosen segment fades the thumb too. Keyboard focus draws the 1 px solid v5 focus ring 1 px inside the segment, above its neighbours, never after a mouse press. When the segments do not fit they wrap into balanced rows (3 as 1 + 1 + 1, 4 as 2 + 2, 5 as 3 + 2, 6 as 3 + 3); on a coarse pointer the intact group scrolls sideways in a J3ScrollArea named by the label, else Choices. Known limits in #277 (Segmented layout updates) include pointer changes and automatic direction changes. The group reads (pointer: coarse) once at mount and keeps that layout until remounted. Changing text under an inherited dir=auto can leave the thumb out of place. The thumb and rows are measured after mount, so server and client renders match; until then the chosen segment fills itself. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The group's one tab stop: the chosen segment, else the first enabled segment: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3SegmentedItem[]` | No | — | Ordered entries to display. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--v5-motion-motion-ease`
- `--v5-motion-quick`
- `--v5-motion-regular`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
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
