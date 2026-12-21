# @j3w1/ui 5.0.0-alpha.0 — J3SplitButton

Theme 5.0.0-alpha.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3splitbutton/)

Keep a common command one click away and place its alternatives in a menu.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3SplitButton, J3Text } from "@j3w1/ui";

const message = ref("");
</script>

<template>
  <J3Cluster>
    <J3SplitButton
      label="Sync now"
      :options="['From a date', 'Full history']"
      @click="message = 'Sync requested'"
      @select="message = String($event)"
    />
    <J3SplitButton
      label="Rotate"
      icon="rotate"
      icon-only
      variant="outline"
      :options="['Reload', 'Full history']"
      @click="message = 'Rotate requested'"
      @select="message = String($event)"
    />
    <J3SplitButton
      label="Study"
      variant="outline"
      :options="['Study new', 'Re-study']"
      @click="message = 'Study requested'"
      @select="message = String($event)"
    />
    <J3Text role="status" :text="message" />
  </J3Cluster>
</template>
```

## Usage

Tab reaches both halves. Down opens alternatives. Escape returns to the menu trigger.

### On phones

Use the main action directly or open its alternatives in a sheet.

## States

- Rest: a 1 px structure frame around both halves; primary and danger halves are filled, outline halves sit on the canvas
- Hover on either half: that half brightens (primary to active red, danger to its hover red, outline to the selected fill)
- Pressed on either half
- Menu open: the frame turns control red and the chevron turns over
- Primary, danger and outline variants. The chevron is heading white on the primary and danger fills in every enabled state; the rose chevron that brightens on hover and turns active red while open (decision 223) is the outline split button's
- Disabled (38%) and loading: the trigger is disabled and the menu closes
- Keyboard focus on either half: a 1 px focus ring 1 px inside the half

## Keyboard

Tab reaches both halves in source order: the main action first, then the menu trigger. Enter and Space activate the main action or toggle the menu trigger. ArrowDown and ArrowUp on the menu trigger open alternatives (updating open and aria-expanded). Escape closes the open state and returns focus to the menu trigger. Disabled buttons are skipped; while loading, the main action stays focusable with aria-busy and ignores activation while the menu trigger is disabled. Both halves draw a 1 px solid v5 focus ring 1 px inside their edge on keyboard focus only, never after a mouse press.

## Accessibility

Joins a primary action J3Button and a 26 px menu trigger button inside one 24 px tall outer frame (1 px v5 structure border at rest, v5 control red while open, v5 disabled border when disabled) with square corners and no inner borders on the halves. The main half takes label as its visible text and aria-label (falling back to "Run action"); iconOnly hides the text while keeping the accessible name and defaults to the play icon when neither icon nor the #icon slot is provided. The menu trigger is named "More actions" with aria-haspopup="menu", aria-expanded reflecting open (v-model:open, or internal state when unset), and an 8 x 5 px chevron that turns 180 degrees while open. Outline rests on v5 canvas with v5 text labels, a v5 rose chevron that brightens to v5 bright on hover and turns v5 active red while open, v5 selected hover fill, v5 select pressed fill, and a 60 % inset v5 structure divider that hides on hover, press or open. Primary fills both halves with v5 control red (v5 active on hover, v5 primary solid divider) and danger fills both halves with v5 primary red (v5 primary-hover on hover, v5 select solid divider), both keeping v5 heading ink and chevron across enabled states. Disabled sets 38 % opacity, no fill, not-allowed cursor and no hover change. Loading shows the 12 px spinner arc on the main half and disables the trigger. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The main action button: 1 px solid v5 focus red, 1 px inside its edge.
- The menu trigger button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `label` | `string` | No | — |
| `options` | `readonly J3SplitButtonOption[]` | No | — |
| `loading` | `boolean` | No | `false` |
| `disabled` | `boolean` | No | `false` |
| `icon` | `string` | No | — |
| `iconOnly` | `boolean` | No | `false` |
| `variant` | `"primary" \| "outline" \| "danger"` | No | `"primary"` |
| `open` | `boolean` | No | — |
| `selectable` | `boolean \| "all"` | No | — |

| Slot | Props |
| --- | --- |
| `icon` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |
| `select` | `option: J3SplitButtonOption` |
| `update:open` | `open: boolean` |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-primary`
- `--color-v5-primary-hover`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--density-control-height`
- `--density-control-padding-x`
- `--font-weight-regular`
- `--mono`
- `--radius-none`
- `--v5-motion-motion-regular`
- `--v5-motion-quick`
- `--v5-size-control-height`
- `--v5-size-control-padding`
- `--v5-size-hair`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- J3IconButton
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
