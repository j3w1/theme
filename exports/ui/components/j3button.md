# @j3w1/ui 5.0.0-alpha.0 — J3Button

Theme 5.0.0-alpha.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3button/)

Use a button to change something on this page. Use a link to take the reader somewhere else.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3PlatformMark, registerMarks } from "@j3w1/ui";

registerMarks({
  north: {
    svg: '<svg viewBox="0 0 16 16"><path d="M8 1 15 15 8 11 1 15Z"/></svg>',
    color: "#ffa2a7",
  },
});

const message = ref("");
</script>

<template>
  <J3Cluster>
    <J3Button variant="primary" @click="message = 'Draft saved locally'">Save changes</J3Button>
    <J3Button @click="message = 'Preview opened'">Preview</J3Button>
    <J3Button variant="tertiary" @click="message = 'Cancelled'">Cancel</J3Button>
    <J3Button variant="danger" icon="trash" @click="message = 'Simulated removal'">Delete workspace</J3Button>
    <J3Button @click="message = 'Sample destination selected'"><template #mark><J3PlatformMark platform="north" /></template>Send to North</J3Button>
    <span role="status">{{ message }}</span>
  </J3Cluster>
</template>
```

## Usage

Reserve primary for the main action in a group. Use secondary for standard actions, tertiary for quiet actions, and danger for destructive operations. Keep labels concise and verb-led.

### Do and don't

- Do: One primary per group, a label that says the action.
- Don't: Two primaries side by side, or a label like “Click here”.

### On phones

Adjacent buttons wrap together when space runs out.

### Anatomy

1. **Label** names the action with a verb.
2. **Busy state** keeps the button width and replaces its label with a spinner.
3. **Focus ring** surrounds the button when reached by keyboard.

## States

- default
- hover
- focus-visible
- pressed
- disabled
- loading

## Keyboard

Tab to the button. Enter activates it on press and Space on release. A disabled button is skipped. A busy (loading) button keeps its tab stop and its focus, but Enter, Space and clicks do nothing, and a busy submit button does not submit its form. The ring shows on keyboard focus only, never after a mouse press: 1 px solid v5 focus red 2 px outside the button, or 1 px outside a primary button, whose frame turns transparent while the ring shows; under forced colours it is Highlight.

## Accessibility

A native button: name the action with a verb in the default slot. An icon-only button (an icon or a mark and no default slot) needs aria-label, aria-labelledby or title; development builds warn when it has none. Levels follow v1.38: primary is a deep red fill (#7d1310) in a 1 px v5 active frame (#e53935) with a bright label in bold; secondary is a black fill in a 1 px v5 line frame with a bright label; tertiary has no fill or frame and a bright label; danger has no fill, a 1 px v5 active frame and a v5 danger label in bold. Every level is 24 px tall with 8 px sides, 11.5 px mono labels and square corners; colours change over v5.motion-fast. Under a hovering pointer, primary takes the v5 primary-hover fill and the others the v5 hover fill, and danger's label turns heading; a mouse press keeps that look, while Space held with the pointer away fills tertiary and danger with the v5 select fill. icon draws a 16 px J3Icon 8 px before the label in the v5 icon colour (danger and disabled buttons keep the label colour); the icon slot takes its place. The mark slot holds a registered J3PlatformMark, drawn before the icon; the button keeps its colours, and the mark's platform name comes first in the button's name. Without a label the button is an 18 px icon in a 32 px square, or 20 px in 36 px for primary. disabled uses the native disabled state and aria-disabled: 38 % opacity, a 1 px v5 disabled border, no fill and a not-allowed cursor, unchanged under the pointer. An app's own aria-disabled looks the same and blocks activation, but the button keeps its tab stop, with the ring at full strength. loading sets aria-busy and aria-disabled, hides the label at the same width (the button keeps its label colour, primary's turns transparent, as v1.38; an element in the label is hidden by opacity, so a text or element label still names the button) and turns one 12 px arc in its middle once every v5.busy-turn (650 ms), in heading on primary, v5 active on secondary, the label colour on tertiary and v5 danger on danger; the arc stops under reduced motion. A busy button keeps its level's look under the pointer, on keyboard focus and when pressed, including the row look below and the v5 select fill of a tertiary or danger button held with Space. Announce the busy action's result yourself; the button does not speak. A button that shares a line with other controls (in a J3Cluster, a button group, a split button or a toolbar even when it wraps, or beside another control in any other parent) takes v1.38's row look once mounted: secondary and tertiary labels turn v5 text rose, heading on hover, keyboard focus and when pressed, selected, expanded or current (a touch press keeps the rose label, as v1.38), and icons on every level take the label colour; a standalone button keeps its bright label and heading icon. Each row container shares one ResizeObserver and one MutationObserver among its buttons, released with the last; server-rendered markup shows the standalone look until it hydrates, with no layout change. A parent that owns a button's place sets a tone with these CSS custom properties instead of restyling the button, and each falls back to the look above when unset: --j3-button-tertiary-border (a tertiary button's frame, default 1 px solid transparent), --j3-button-tertiary-icon-only-color (an enabled icon-only tertiary button's text colour outside a row, default v5 text; it colours slotted content and the busy arc, not a J3Icon glyph, which keeps its v5 icon colour), --j3-button-tertiary-press-bg (a tertiary button's fill while pressed with the pointer away, default v5 select), --j3-button-secondary-row-color (a secondary button's resting label in a row, default v5 text), --j3-button-danger-bg (a danger button's fill at rest and while pressed with the pointer away, default none at rest and v5 select pressed), --j3-button-danger-hover-color (a danger button's label under the pointer, default v5 heading), --j3-button-danger-color (its resting label, default v5 danger), --j3-button-danger-border (its border colour, default v5 active), --j3-button-danger-hover-bg (its fill under the pointer, busy or not, default v5 hover), --j3-button-danger-hover-border (its border colour under the pointer while not busy, default its resting border) and --j3-button-danger-arc (its busy arc, default v5 danger). They inherit, so set them on the button or on the region that holds it; J3Dialog sets them for its Close and footer buttons, and J3ConfirmDialog for its filled danger confirm. Disabled buttons keep their own fill and border colour. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The button (secondary, tertiary and danger): 1 px solid v5 focus red, 2 px outside its edge.
- A primary button, whose frame clears while the ring shows: 1 px solid v5 focus red, 1 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` | Choose primary, secondary, tertiary or danger. Reserve primary for the main action. |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` | Use submit inside a form. Reset restores native form defaults. |
| `disabled` | `boolean` | No | `false` | Remove the action from the tab order. Explain the prerequisite nearby. |
| `loading` | `boolean` | No | `false` | Keep the label width, set aria-busy and suppress clicks. |
| `icon` | `string` | No | — | Place a named icon before the label. The #icon slot takes priority. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Name the action with a verb. |
| `icon` | — | Place a named icon before the label. The #icon slot takes priority. |
| `mark` | — | Place a registered J3PlatformMark before the label. Keep the normal button colours. |

| Event | Payload | Description |
| --- | --- | --- |
| `click` | `event: MouseEvent` | Fires when the user requests click. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `focus` | — | `void` | Focus the underlying control. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-green`
- `--color-v5-heading`
- `--color-v5-hint`
- `--color-v5-hover`
- `--color-v5-icon`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-primary`
- `--color-v5-primary-hover`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--density-control-height`
- `--density-control-padding-x`
- `--font-weight-bold`
- `--font-weight-regular`
- `--j3-button-danger-arc`
- `--j3-button-danger-bg`
- `--j3-button-danger-border`
- `--j3-button-danger-color`
- `--j3-button-danger-hover-bg`
- `--j3-button-danger-hover-border`
- `--j3-button-danger-hover-color`
- `--j3-button-secondary-row-color`
- `--j3-button-tertiary-border`
- `--j3-button-tertiary-icon-only-color`
- `--j3-button-tertiary-press-bg`
- `--mono`
- `--radius-none`
- `--v5-motion-busy-turn`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-arc-size`
- `--v5-size-control-height`
- `--v5-size-control-icon-gap`
- `--v5-size-control-padding`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3CopyButton](https://j3w1.github.io/theme/components/j3copybutton/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
- [Forms](https://j3w1.github.io/theme/forms/)

## Change note

J3Button is 24 px tall. Labels use 12 px text.
