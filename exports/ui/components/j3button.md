# @j3w1/ui 5.0.0-alpha.0 — J3Button

Theme 4.0.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3button/)

## Example

```vue
<script setup lang="ts">
import { J3Button } from "@j3w1/ui";

const emit = defineEmits<{ save: [] }>();
</script>

<template>
  <J3Button variant="primary" @click="emit('save')">Save changes</J3Button>
</template>
```

## Keyboard

Tab to the button. Press Enter or Space to activate it. Disabled buttons are skipped.

## Accessibility

Use a visible action label in the default slot. The native button exposes its disabled state.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` |
| `type` | `"button" \| "submit" \| "reset"` | No | `"button"` |
| `disabled` | `boolean` | No | `false` |
| `selectable` | `boolean \| "all"` | No | Inherited (fallback `true`) |

| Slot | Props |
| --- | --- |
| `default` | — |

| Event | Payload |
| --- | --- |
| `click` | `event: MouseEvent` |

## Tokens

- `--border-width-default`
- `--color-action-destructive-border`
- `--color-action-destructive-hover-bg`
- `--color-action-destructive-hover-text`
- `--color-action-destructive-pressed-bg`
- `--color-action-destructive-text`
- `--color-action-primary-bg`
- `--color-action-primary-border`
- `--color-action-primary-hover-bg`
- `--color-action-primary-pressed-bg`
- `--color-action-primary-text`
- `--color-action-secondary-bg`
- `--color-action-secondary-border`
- `--color-action-secondary-hover-bg`
- `--color-action-secondary-pressed-bg`
- `--color-action-secondary-text`
- `--color-action-tertiary-hover-bg`
- `--color-action-tertiary-text`
- `--color-border-active`
- `--color-border-disabled`
- `--color-interaction-disabled-bg`
- `--color-interaction-focus-ring`
- `--color-interaction-focus-ring-container`
- `--color-interaction-pressed-bg`
- `--color-surface-default`
- `--color-text-disabled`
- `--control-height`
- `--control-icon-gap`
- `--control-padding`
- `--density-control-height`
- `--density-control-padding-x`
- `--focus-offset`
- `--font-ui`
- `--font-weight-regular`
- `--leading-ui`
- `--mono`
- `--radius-none`
