# @j3w1/ui 5.0.0-alpha.0 — J3Toolbar

Theme 5.0.0-alpha.0 · Navigation > In the page

[Documentation](https://j3w1.github.io/theme/components/j3toolbar/)

Collect related tools in one keyboard group.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3Provider, J3Toolbar } from "@j3w1/ui";

const view = ref<string | number>("List");
const busy = ref(false);
const items = ["List", "Grid", "Whitespace"];
</script>

<template>
  <J3Provider>
    <J3Cluster>
      <J3Toolbar v-model="view" label="View tools" :items="items" />
      <J3Button :loading="busy" @click="busy = !busy">Save</J3Button>
    </J3Cluster>
  </J3Provider>
</template>
```

## Usage

Use arrows to move between tools and Enter to activate. Each tool gets a full-width pressed treatment.

### Do and don't

- Do: Use J3Toolbar for view-local actions and J3AppBar for top-level app navigation.
- Don't: Don’t cram more than one primary filled button into a single toolbar.

### On phones

Commands wrap or scroll in their own strip so the page keeps its width.

### Anatomy

1. **Groups** keep related tools together.
2. **Inset** dividers separate unfilled neighbours.

## States

- Default
- Busy action (0 px shift)

## Keyboard

The toolbar is one tab stop: the focused, active, or first enabled tool button. ArrowRight / ArrowDown and ArrowLeft / ArrowUp move focus through enabled buttons with wrapping, skipping disabled tools, without changing selection; Home and End jump to the first and last enabled tool. Enter and Space activate the focused button unless disabled or busy (loading). Tab leaves the toolbar.

## Accessibility

Renders role="toolbar" (named by label or aria-label / aria-labelledby) framing native J3Button tools inside a 1 px v5 tool-frame (D-075) border, switching to 1 px v5 structure with faded 1 px vertical seams between adjacent toggle items (aria-pressed). Unselected toggle items draw v5 muted ink (lifting to v5 bright on v5 selected on hover); pressed items draw bold v5 heading ink on v5 select (v5 on-hover / v5 on-press, D-062). Disabled items fade to 38 % with cursor not-allowed and cannot be reached or activated. Busy items (loading=true) set aria-busy="true" and aria-disabled="true", turn J3Button's 12 px arc while keeping their label width (0 px horizontal shift), and block activation while busy. Keyboard focus draws a 1 px solid v5 focus ring 1 px inside the button, never after a mouse press; under forced colours, focus rings use Highlight, and pressed buttons use a Highlight fill with HighlightText ink and a HighlightText ring. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The toolbar's one tab stop: the focused or active enabled tool button: 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `items` | `readonly J3ToolbarItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3ToolbarItem; active: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3ToolbarItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-muted`
- `--color-v5-on-hover`
- `--color-v5-on-press`
- `--color-v5-select`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--color-v5-tool-frame`
- `--font-weight-bold`
- `--font-weight-regular`
- `--radius-none`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
