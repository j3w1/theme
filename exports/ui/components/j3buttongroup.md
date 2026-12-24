# @j3w1/ui 5.0.0-alpha.0 — J3ButtonGroup

Theme 5.0.0-alpha.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3buttongroup/)

Keep related actions together while each retains its own focus stop.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3ButtonGroup, J3Cluster } from "@j3w1/ui";

const message = ref("");
</script>

<template>
  <J3Cluster :gap="8">
    <J3ButtonGroup label="History">
      <J3Button v-for="action in ['Back', 'Forward', 'Reload']" :key="action" @click="message = action">{{ action }}</J3Button>
    </J3ButtonGroup>
    <small role="status">{{ message }}</small>
  </J3Cluster>
</template>
```

## Usage

Use one primary action per group. Choose a toolbar for arrow-key navigation between tools.

### Do and don't

- Do: Group 2–4 tightly related actions.
- Don't: Don’t mix unrelated destructive and navigation actions in one joined strip.

### On phones

Keep related commands together and swipe a long group to reach the rest.

### Anatomy

1. **Group** keeps related actions in a single frame.
2. **Dividers** stop short of the top and bottom edges.

## States

- Default group
- Disabled member (38%)
- Busy member (12 px arc)

## Keyboard

Tab and Shift+Tab visit independent buttons in source order, skipping disabled members. Enter and Space activate the focused button. Busy members stay in the sequence and ignore activation. Arrow keys do not move focus. The keyboard ring sits 3 px inside each member and clears on a mouse press. It is v5 focus red, and v5 heading on a primary button and on a pressed primary or danger toggle.

## Accessibility

Name the group with label or aria-labelledby. Place J3Button and J3ToggleButton children in the default slot. Each member keeps its own accessible name and state. The group draws one 1 px structure frame around a single row of 22 px text buttons. A long row scrolls horizontally within its frame, under the kit scrollbar. A label wider than the available space ends in an ellipsis and wraps in full on keyboard focus. Labelled group members take 16 px icons; larger slot content is not sized by the group and grows on keyboard focus. Toggle labels reserve their bold width and pressed primary toggles keep the primary fill. A 1 px gradient separates unfilled neighbours. Disabled labels fade to 38% while joins stay visible. A loading button keeps its width, shows a 12 px arc and sets aria-busy and aria-disabled. Announce progress in a nearby status region. Group selection follows the provider and defaults to off.

## Focus ring

- Each enabled button, including a busy button or toggle (v5 heading on a primary button and a pressed primary or danger toggle): 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--density-control-height`
- `--font-weight-bold`
- `--font-weight-regular`
- `--mono`
- `--v5-motion-motion-regular`
- `--v5-size-control-height`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
