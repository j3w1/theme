# @j3w1/ui 5.0.0-alpha.0 — J3Icon

Theme 5.0.0-alpha.0 · Text and content > Icons and marks

[Documentation](https://j3w1.github.io/theme/components/j3icon/)

Use a familiar symbol at a consistent optical size.

## Example

```vue
<script setup lang="ts">
import { J3Icon } from "@j3w1/ui";
</script>

<template>
  <!-- J3Icon draws in currentColor; the element that holds it supplies the role. -->
  <p style="color: var(--color-v5-icon)"><J3Icon name="incoming" /> Incoming</p>
  <p style="color: var(--color-v5-muted)"><J3Icon name="outgoing" /> Outgoing</p>
  <p style="color: var(--color-v5-active)"><J3Icon name="transfer" :size="18" /> Transfer</p>
  <p style="color: var(--color-v5-heading)"><J3Icon name="exchange" brand /> Exchange</p>
  <p><J3Icon name="j3w1" :size="24" /> j3w1</p>
</template>
```

## Usage

Icons are decorative. For an action, use a named J3IconButton. Browse all available symbols on the Icons page.

### Do and don't

- Do: Pair an unfamiliar symbol with a short verb.
- Don't: Do not let a status replace the name of the record.

### On phones

Keep the icon next to its label when a group wraps.

### Anatomy

1. **Shape** follows the selected icon name.
2. **Colour** inherits from its context unless a brand mark has its own colour.

## States

- The component has one state; the examples above show it.

## Keyboard

The decorative icon adds no tab stop. Put the accessible name on the control.

## Accessibility

Pair symbols with visible text. The icon is hidden from assistive technology. Size follows density unless specified in pixels. The icon draws in currentColor: the element that holds it supplies the colour role, and brand adds only the j3-icon-brand class. v1.38's 16-unit icons (inbox, globe, more) keep their own 1.35 stroke, and its role marks (rm-) and status glyphs (sg-) are filled; this full set needs app.use(UI). A name with nothing to draw stays empty and warns once in development. Selection follows the provider and defaults to off for chrome.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | Yes | — | Movement symbols include incoming, outgoing, credit, refund and transfer. |
| `size` | `number` | No | — | Size variant or display dimension. |
| `brand` | `boolean` | No | `false` | Draw a brand mark in its own colours. Without it, most marks take the text colour. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

## Tokens

- `--color-v5-rose`
- `--density-icon`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
