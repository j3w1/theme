# @j3w1/ui 5.8.1 — J3Icon

Theme 5.8.1 · Text and content > Icons and marks

[Documentation](https://j3w1.github.io/theme/components/j3icon/)

Use a familiar symbol at a consistent optical size.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Icon, J3Text } from "@j3w1/ui";

const names = ["incoming", "outgoing", "credit", "refund", "transfer", "pr-draft", "pr-running", "pr-failed", "pr-ready", "pr-merged", "pr-closed"];
</script>

<template>
  <!-- J3Icon draws in currentColor, so it takes the text colour of the element that holds it. -->
  <J3Cluster>
    <J3Cluster v-for="name in names" :key="name"><J3Icon :name="name" :size="18" /><J3Text :text="name" /></J3Cluster>
  </J3Cluster>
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

Pair symbols with visible text. Decorative icons are hidden from assistive technology; the six pull-request state icons (pr-draft, pr-running, pr-failed, pr-ready, pr-merged, pr-closed) live in the full icon set (app.use(UI)), expose role img with a descriptive screen-reader label and carry default status colours (muted, gold, danger, status-ok, status-merged, danger) that callers can override with color; pr-running, pr-failed and pr-ready share the open pull-request glyph, so pair them with visible text or J3Status where colour cannot be the sole cue. Size follows density unless specified in pixels. Other icons draw in currentColor: the element that holds it supplies the colour role, and brand adds only the j3-icon-brand class. The 16-unit icons (inbox, globe, more) keep their own 1.35 stroke, and the role marks (rm-) and status glyphs (sg-) are filled; this full set needs app.use(UI). A name with nothing to draw stays empty and warns once in development. Selection follows the provider and defaults to off for chrome.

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

- `--color-v5-danger`
- `--color-v5-gold`
- `--color-v5-muted`
- `--color-v5-status-merged`
- `--color-v5-status-ok`
- `--color-v5-text`
- `--density-icon`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Kbd](https://j3w1.github.io/theme/components/j3kbd/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
