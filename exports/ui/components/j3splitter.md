# @j3w1/ui 5.0.0-alpha.0 — J3Splitter

Theme 5.0.0-alpha.0 · Layout > Page

[Documentation](https://j3w1.github.io/theme/components/j3splitter/)

Let the reader resize a list beside its detail view.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Splitter, J3Stack, J3Text } from "@j3w1/ui";

// The first pane's share of the width, in percent.
const split = ref(38);
</script>

<template>
  <J3Splitter v-model="split" label="Resize explorer" :min="10" :max="80">
    <template #first>
      <J3Stack :padding="8">
        <J3Text kind="strong" text="Explorer" />
        <J3Text text="tokens.css" />
        <J3Text text="styles.css" />
        <J3Text text="J3Button.vue" />
      </J3Stack>
    </template>
    <template #second>
      <J3Stack :padding="8">
        <J3Text kind="strong" text="Editor" />
        <J3Text :text="`Left pane · ${split}%`" />
      </J3Stack>
    </template>
  </J3Splitter>
</template>
```

## Usage

Use Left and Right on the separator. The model is a percentage. Enable stack when a phone needs a single column.

### Do and don't

- Do: Clamp min/max bounds so neither pane collapses unreadable controls.
- Don't: Don’t build mouse-only drag dividers that cannot be resized by keyboard.

### On phones

Drag the divider horizontally. A vertical swipe still scrolls the page.

### Anatomy

1. **Grip** moves the boundary between panes.
2. **Arrow** keys adjust the split without dragging.

## States

- Rest handle (6 px)
- Focused / active

## Keyboard

The divider is one tab stop. Left and Right move it two percentage points, Home and End move it to min and max. While dragging it with the pointer, Escape puts it back where the drag began.

## Accessibility

The divider is a vertical separator named by label (default "Resize panels") with aria-valuenow, aria-valuemin and aria-valuemax in percent. The value is the first pane's share of the width, rounded to a whole percent and kept between min (default 15) and max (default 85). As v1.38 measures it: a 1 px v5 track frame on the canvas, panes inset 8 / 12 px, a 10 px divider column with a 1 px active-red line and a grip of three 4 px dots 7 px apart, both turning accent red with a 2 px line on hover and while dragging, and a 1 px v5 focus ring 2 px outside the divider on keyboard focus. On a touch screen every drag that starts on the divider moves it; the page scrolls from the panes. With stack, a screen 600 px wide or less shows the panes as one column with a 12 px gap and no divider.

## Focus ring

- The divider: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `modelValue` | `number` | No | `42` | Parent value for modelValue. |
| `min` | `number` | No | `15` | Lower bound of the control. |
| `max` | `number` | No | `85` | Upper bound of the control. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `stack` | `boolean` | No | `false` | Stack content on narrow screens. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `first` | — | Provide custom first content. |
| `second` | — | Provide custom second content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: number` | Write the new value to modelValue. |

## Tokens

- `--color-v5-accent`
- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-text`
- `--color-v5-track`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-hair`
- `--v5-type-font-panel`

## Related

- [J3Provider](https://j3w1.github.io/theme/components/j3provider/)
- [J3Page](https://j3w1.github.io/theme/components/j3page/)
- [J3PageHeader](https://j3w1.github.io/theme/components/j3pageheader/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3ScrollArea](https://j3w1.github.io/theme/components/j3scrollarea/)
- [J3Stack](https://j3w1.github.io/theme/components/j3stack/)
- [J3Cluster](https://j3w1.github.io/theme/components/j3cluster/)
- [J3Grid](https://j3w1.github.io/theme/components/j3grid/)
