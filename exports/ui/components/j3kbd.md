# @j3w1/ui 5.0.0-alpha.0 — J3Kbd

Theme 5.0.0-alpha.0 · Text and content > Text

[Documentation](https://j3w1.github.io/theme/components/j3kbd/)

Show a single physical key inside a shortcut.

## Example

```vue
<script setup lang="ts">
import { J3Cluster, J3Kbd, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3Stack :gap="12">
    <J3Cluster :gap="16">
      <J3Cluster><J3Kbd>Ctrl</J3Kbd> + <J3Kbd>K</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd>Shift</J3Kbd> + <J3Kbd>Alt</J3Kbd> + <J3Kbd>F</J3Kbd></J3Cluster>
      <J3Cluster><J3Kbd v-for="key in ['Esc', 'Enter', '↑', '↓']" :key="key">{{ key }}</J3Kbd></J3Cluster>
    </J3Cluster>
    <J3Cluster><J3Kbd>K</J3Kbd><J3Text kind="small" text="Rest · black face and rose legend" /></J3Cluster>
    <J3Cluster><J3Kbd pressed>K</J3Kbd><J3Text kind="small" text="Pressed · 1 px sink and bright legend" /></J3Cluster>
    <J3Cluster><J3Kbd variant="lit">K</J3Kbd><J3Text kind="small" text="Optional backlight" /></J3Cluster>
  </J3Stack>
</template>
```

## Usage

Render each key separately. Use the default black cap in a shortcut. Choose the lit variant only when the key itself needs emphasis.

### Do and don't

- Do: Use a separate cap for each key.
- Don't: Avoid a single cap for an entire shortcut.

### On phones

Key names remain readable hints. The nearby control performs the action on touch.

### Anatomy

1. **Face** is black with a quiet frame.
2. **Legend** lights on press without shifting the key.

## States

- Rest · black face
- Pressed · 1 px sink

## Keyboard

The key cap is not focusable and adds no tab stop. It only names a key; the shortcut itself belongs to the control or page.

## Accessibility

Use one J3Kbd per key, never "Ctrl+K" as plain text; assistive technology reads the key's text. The quiet key is 20 px tall with 3 px corners, a black face, a 1 px line frame and its legend at 11 px in the mono face. pressed (or holding it down) lights the legend red with a glow on the text and a faint red glare of about 2 px around the key, and sinks it 1 px, changing with v5.motion-fast; under reduced motion only the colour changes. variant "lit" is the opt-in showcase key: a bold v5 ember legend at 12 px on the v5 cap face, in a v5 accent frame with a 2 px canvas edge below and a red glow. The key is chrome, so selection is off unless selectable turns it on.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"quiet" \| "lit"` | No | `"quiet"` | The default and quiet keys have black faces. Set lit to opt into the backlit treatment. |
| `pressed` | `boolean` | No | `false` | Show the key held down, with a lit legend. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-cap`
- `--color-v5-control`
- `--color-v5-danger`
- `--color-v5-ember`
- `--color-v5-key-legend-pressed`
- `--color-v5-keyword`
- `--color-v5-line`
- `--color-v5-text`
- `--color-v5-thumb-expanded`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-size-key-radius`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3Text](https://j3w1.github.io/theme/components/j3text/)
- [J3Prose](https://j3w1.github.io/theme/components/j3prose/)
- [J3Match](https://j3w1.github.io/theme/components/j3match/)
- [J3RelativeTime](https://j3w1.github.io/theme/components/j3relativetime/)
- [J3Icon](https://j3w1.github.io/theme/components/j3icon/)
- [J3PlatformMark](https://j3w1.github.io/theme/components/j3platformmark/)
