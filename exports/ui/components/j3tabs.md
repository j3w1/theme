# @j3w1/ui 5.0.0-alpha.0 — J3Tabs

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3tabs/)

Switch between sibling views and keep live counts visible.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Provider, J3Tabs } from "@j3w1/ui";

const tab = ref<string | number>("General");
const items = [
  { label: "General", icon: "forms", count: 3 },
  { label: "Appearance", icon: "grid", count: 12 },
  { label: "Keys", icon: "keyboard", count: 8 },
];
</script>

<template>
  <J3Provider>
    <J3Tabs v-model="tab" label="Settings" :items="items" />
  </J3Provider>
</template>
```

## Usage

Arrow keys move between enabled tabs. Preserve the selected key when counts change.

### Styling hooks

Density hook: a parent short of room sets `--j3-tabs-tab-padding-x`, the side padding of each tab (v5 space-8 when unset). J3AppBar sets v5 space-6 at its fallback-dense step.

### Do and don't

- Do: Keep tab labels to 1–2 words and keep the active tab scrolled in view.
- Don't: Don’t wrap tabs onto 3 rows; scroll horizontally in one compact strip.

### On phones

Swipe the tab strip sideways. The edge cue indicates more destinations.

### Anatomy

1. **Labels** identify the views.
2. **Underline** marks the active view.
3. **Strip** scrolls horizontally when the tabs need more room.

## States

- Active & idle
- Disabled tab (38%)

## Keyboard

The tablist is one tab stop: the active tab, else the first enabled one. Left, Right, Up and Down arrows move selection and focus together to the next or previous enabled tab, wrapping at either end; Home and End choose the first and last enabled tab. Disabled tabs are skipped; a disabled strip has no tab stop. Tab leaves the tablist. Focus follows the tab key through reordering and falls back cleanly when the focused tab disappears or becomes disabled.

## Accessibility

A horizontal single-row tablist inside an embedded J3ScrollArea (named by label, else "Tabs"; its viewport adds no extra tab stop). Each tab is a native button with role tab and aria-selected true or false, emitting update:modelValue with the key and select with the raw item. Items accept strings, numbers or objects with label, value, disabled, icon (14 px J3Icon), platform (resolved from registered J3PlatformMark or brand-registered J3Icon) and count (written as 1,200 in every locale, in tabular 11 / 18 px v5 caption); the item slot replaces the icon and label while keeping live counts visible. Inactive tabs draw 12 / 18 px (D-061 rem products) in v5 muted on transparent; the active tab draws bold v5 heading on v5 canvas with a 2 px sliding v5 accent underline (140 ms ease-out, instant on first paint, resize and under reduced motion; SSR draws a static 2 px accent fallback before hydration). Hover lifts idle tabs to v5 text on v5 ghost-hover and active tabs to v5 hover (hover pointers only). Disabled tabs fade to 38 % with a 1 px v5 disabled border and not-allowed cursor. Keyboard focus draws the 1 px solid v5 focus ring 3 px inside the tab (v1.38 html:3428), never after a mouse press. Tabs never wrap: overflowing strips scroll sideways, keep the active tab in view with 24 px edge-fade clearance, and on coarse pointers span full width with a visible horizontal indicator and a static canvas edge fade. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The tablist's one tab stop: the selected tab, else the first enabled tab: 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3TabsItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3TabsItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3TabsItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-accent`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-disabled-border`
- `--color-v5-focus`
- `--color-v5-ghost-hover`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-text`
- `--j3-tabs-tab-padding-x`
- `--v5-motion-motion`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-gutter`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
