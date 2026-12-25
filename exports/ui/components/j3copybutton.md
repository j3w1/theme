# @j3w1/ui 5.0.0 — J3CopyButton

Theme 5.0.0 · Actions > Buttons

[Documentation](https://j3w1.github.io/theme/components/j3copybutton/)

Copy a value with one action.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CopyButton, J3Stack } from "@j3w1/ui";

defineProps<{ markdown: string }>();

// Simulate a failed copy, then return to the resting button.
const state = ref<"error" | undefined>();
function fail() {
  state.value = "error";
  setTimeout(() => (state.value = undefined), 1600);
}
</script>

<template>
  <J3Stack :gap="8">
    <!-- value shows the text in a rail beside the button. -->
    <div class="line">
      <J3CopyButton value="pnpm add @j3w1/ui" label="Copy install command" :state="state" />
      <J3Button variant="tertiary" @click="fail">Simulate failure</J3Button>
    </div>
    <J3CopyButton :text="markdown" label="Copy page as Markdown" show-label />
  </J3Stack>
</template>

<style scoped>
.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--v5-size-space-8);
}
</style>
```

## Usage

Pass value to show the code and its button in one field. Use text for a standalone action. Only the icon changes when the clipboard responds.

### Do and don't

- Do: Keep the value visible for manual selection.
- Don't: Avoid a second action for the same value.

### On phones

Tap once to copy. The glyph confirms the result without changing the label.

### Anatomy

1. **Value** stays selectable in a single-line field.
2. **Copy action** sits inside the trailing edge and changes to a check or cross.
3. **Label** remains unchanged during feedback.

## States

- Icon-only · rest
- Icon-only · hover
- Icon-only · keyboard focus
- Icon-only · copied
- Icon-only · failed
- Icon-only · disabled (38%)
- Labelled · rest
- Labelled · hover
- Labelled · keyboard focus
- Labelled · copied (no tooltip)
- Labelled · failed
- Labelled · disabled (38%)

## Keyboard

Tab reaches the button unless disabled. Enter copies on press and Space on release. Focus stays on the button. The 1 px solid v5 focus ring sits 2 px outside the button and appears only on keyboard focus. A long visible value scrolls horizontally and has its own tab stop.

## Accessibility

The label names the native button and showLabel also displays it. The icon-only button has an 18 px icon in a 32 px square with a v5 edge frame. The labelled button is 24 px tall with a 16 px icon, an 8 px gap and an 11.5 px rose label. Both use an 18 px line. A pointer hover fills the button and removes the icon-only frame. Disabled buttons stay at 38% opacity and keep their frame. The Clipboard API writes text, or the visible selectable value when supplied. Success emits copy with the copied string and shows a green check. Failure emits error with the original reason and shows a danger cross. The label stays in place. A shared polite status announces Copied or Copy failed. After 1.2 seconds the copy icon returns. Reduced motion skips the icon animation. Set state to preview a result.

## Focus ring

- The copy button, icon-only or labelled: 1 px solid v5 focus red, 2 px outside its edge.
- The value viewport when it scrolls: J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | `string` | No | — | Clipboard payload for a standalone button. |
| `value` | `string \| number` | No | — | Display this value and copy it from the trailing icon. |
| `label` | `string` | No | `"Copy"` | Visible or accessible name of the control. |
| `showLabel` | `boolean` | No | `false` | Keep the label visible while the icon shows the result. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `state` | `"copied" \| "error"` | No | — | Show the copied or error result without writing to the clipboard. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `copy` | `value: string` | Emits the copied value. |
| `error` | `error: unknown` | Emits the error returned by the operation. |

## Tokens

- `--color-v5-active`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-code-surface`
- `--color-v5-danger`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-green`
- `--color-v5-hairline`
- `--color-v5-heading`
- `--color-v5-line`
- `--color-v5-rose`
- `--color-v5-text`
- `--font-weight-regular`
- `--j3-button-secondary-row-color`
- `--j3-page-actions-font-size`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-control-icon-gap`
- `--v5-size-hair`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3Button](https://j3w1.github.io/theme/components/j3button/)
- [J3IconButton](https://j3w1.github.io/theme/components/j3iconbutton/)
- [J3SplitButton](https://j3w1.github.io/theme/components/j3splitbutton/)
- [J3ToggleButton](https://j3w1.github.io/theme/components/j3togglebutton/)
- [J3ButtonGroup](https://j3w1.github.io/theme/components/j3buttongroup/)
- [J3Link](https://j3w1.github.io/theme/components/j3link/)
