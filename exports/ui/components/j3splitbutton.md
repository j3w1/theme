# @j3w1/ui 5.1.0 — J3SplitButton

Theme 5.1.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3splitbutton/)

Keep a common command one click away and place its alternatives in a menu.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3SplitButton } from "@j3w1/ui";

// The refresh icon is in the full icon set, which draws in an app that installs the kit: app.use(J3w1UI).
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
      label="Refresh"
      icon="refresh"
      icon-only
      variant="outline"
      :options="['Reload', 'Full history']"
      @click="message = 'Refresh requested'"
      @select="message = String($event)"
    />
    <J3SplitButton
      label="Study"
      variant="outline"
      :options="['Study new', 'Re-study']"
      @click="message = 'Study requested'"
      @select="message = String($event)"
    />
    <span role="status">{{ message }}</span>
  </J3Cluster>
</template>
```

## Usage

Tab reaches both halves. Down opens alternatives. Escape returns to the menu trigger. Moving focus from the open menu to the main half closes the menu.

### Do and don't

- Do: Put the usual action on the main button and alternatives in the menu.
- Don't: Do not leave an icon-only action unnamed.

### On phones

Use the main action directly or open its alternatives in a sheet.

### Anatomy

1. The primary half runs a command. A separate menu trigger opens the alternatives. The primary can use an icon with an accessible label.

## States

- Rest: a 1 px structure frame around both halves; primary and danger halves are filled, outline halves sit on the canvas
- Hover on either half: that half brightens (primary to active red, danger to its hover red, outline to the selected fill)
- Pressed on either half
- Menu open: the frame turns control red, the chevron turns over, and alternatives open in J3Menu (bottom sheet on coarse pointers)
- Primary, danger and outline variants. The chevron is heading white on the primary and danger fills in every enabled state; the rose chevron that brightens on hover and turns active red while open is the outline split button's
- Disabled (38%) and loading: the trigger is disabled and the menu closes
- Keyboard focus on either half: a 1 px focus ring 1 px inside the half

## Keyboard

Tab reaches both halves in source order: the main action first, then the menu trigger. Enter and Space activate the main action or toggle the J3Menu trigger. ArrowDown and ArrowUp on the menu trigger open alternatives in J3Menu and focus the first or last enabled item. Inside the open menu, ArrowDown, ArrowUp, ArrowRight, ArrowLeft, Home and End move roving focus across enabled items (skipping disabled items and dividers), Enter or Space chooses an option (emitting select with the original option, closing the menu and returning focus to the trigger), Escape closes the menu and returns focus to the trigger, and Tab, outside press, or moving focus to the main half closes the menu. Disabled buttons are skipped; while loading, the main action stays focusable with aria-busy and ignores activation while the menu trigger is disabled. Both halves draw a 1 px solid v5 focus ring 1 px inside their edge on keyboard focus only, never after a mouse press. On the primary and danger fills the ring is v5 heading, so it stands out from the red.

## Accessibility

Joins a primary action J3Button and a 26 px J3Menu trigger button inside one shared outer frame (1 px v5 structure border at rest and when disabled, v5 control red while open) with square corners and no inner borders on the halves. At compact density, labelled primary, labelled outline and outline icon-only roots are 24 px tall (22 px halves), labelled danger is 26 px (24 px main), danger icon-only is 34 px (32 x 32 px main) and primary icon-only is 38 px (36 x 36 px main); the 26 px trigger keeps 22 px height, fixed 8 px horizontal padding so the 8 x 5 px chevron stays unclipped, and a 24 px minimum coarse-pointer touch target without widening painted bounds or crossing halves. The main half takes label as its visible text and aria-label (falling back to "Run action"); iconOnly hides the text while keeping the accessible name and defaults to the play icon when neither icon nor the #icon slot is provided. The menu trigger is named "More actions" with aria-haspopup="menu", aria-expanded reflecting open (v-model:open, or internal state when unset), aria-controls referencing the open role=menu list, and a chevron that turns 180 degrees while open. Options (strings, "-" dividers, or objects with label/title/name, value/id/key, icon, keys/keycap, danger, disabled, divider) render inside J3Menu as a desktop popover and a coarse-pointer bottom sheet over the v5 backdrop scrim; choosing an item emits select with the original option, closes the menu and returns focus to the trigger. Outline rests on v5 canvas with v5 text labels, a v5 rose chevron that brightens to v5 bright on hover and turns v5 active red while open, v5 selected hover fill, v5 select pressed fill, and a 60 % inset v5 structure divider that hides on hover, press or open. Primary fills both halves with v5 control red (v5 active on hover, v5 primary solid divider) and danger fills both halves with v5 primary red (v5 primary-hover on hover, v5 select solid divider), primary keeping v5 heading ink and chevron across enabled states, and danger using v5 bright at rest (v5 heading on hover, press or while open); holding press on either trigger or the danger main paints v5 select. Disabled sets 38 % opacity and not-allowed cursor with no hover change, keeping the v5 structure frame, the variant's inner divider, a transparent main half and a v5 canvas trigger fill. Loading shows the 12 px spinner arc (v5 heading on primary, v5 active on outline, v5 danger on danger), keeps busy hover fills on the main half, and disables the trigger on v5 canvas. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The main action button (focus red on the outline variant): 1 px solid v5 heading, 1 px inside its edge.
- The menu trigger button (focus red on the outline variant): 1 px solid v5 heading, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `options` | `readonly J3SplitButtonOption[]` | No | — | Selectable choices in display order. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `icon` | `string` | No | — | Name of the primary symbol. |
| `iconOnly` | `boolean` | No | `false` | Show only the primary icon. Keep label for assistive technology. |
| `variant` | `"primary" \| "outline" \| "danger"` | No | `"primary"` | Choose primary, outline or danger. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `icon` | — | Draw your own symbol in the main half. It replaces the icon prop. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |
| `select` | `option: J3SplitButtonOption` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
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
- `--font-weight-regular`
- `--mono`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-control-height`
- `--v5-size-control-padding`
- `--v5-size-hair`
- `--v5-state-disabled-opacity`
- `--v5-type-font-panel`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
