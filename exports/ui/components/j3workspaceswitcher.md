# @j3w1/ui 5.8.1 — J3WorkspaceSwitcher

Theme 5.8.1 · Navigation > App shell

[Documentation](https://j3w1.github.io/theme/components/j3workspaceswitcher/)

Change the active workspace without mixing its commands into the page tabs.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3WorkspaceSwitcher, type J3WorkspaceSwitcherItem } from "@j3w1/ui";

type Workspace = "work" | "trade";
const selection = ref<Workspace>("work");
const items: J3WorkspaceSwitcherItem<Workspace>[] = [
  { id: "work", label: "Workboard" },
  { id: "trade", label: "Trade · /trade" },
];
</script>

<template>
  <J3WorkspaceSwitcher v-model="selection" label="Workspace" :items="items" />
</template>
```

## Usage

The selected key belongs to the parent. Use select for routing and keep the current workspace visible.

### Do and don't

- Do: Show the current workspace before the list opens.
- Don't: Do not use a navigation label for an unrelated command.

### On phones

Search the workspace sheet and tap the destination to switch.

### Anatomy

1. A labelled list uses stable workspace keys. Supply the current key and update it when the choice changes.

## States

- The component has one state; the examples above show it.

## Keyboard

Tab reaches the trigger. Up, Down, Enter or Space opens the list on the current workspace. Arrow keys wrap through enabled workspaces, Home and End jump to the first and last, and type-ahead moves focus by prefix; none of them switch. Enter or Space switches to the focused workspace, except that Space types into the filter while one is shown. Escape closes the list without switching. Switching or closing with Escape returns focus to the trigger. In the searchable phone sheet, printable keys move from a workspace to the filter, Down moves from the filter to the first enabled match, and Enter switches to that match. Escape in the filter first clears its text; with no text there, or from a workspace, Escape closes the list.

## Accessibility

A J3Select whose options are the workspaces, so its roles, look and list are J3Select's: a button with aria-haspopup listbox and aria-expanded, and options with aria-selected and bold heading text on the current one with no check mark so labels never move. label ("Workspace" when unset) shows above the trigger, names the list, and names the trigger together with the current workspace, which stays visible while the list is open; an aria-label of your own replaces that whole name. The selected key belongs to the parent: switching emits update:modelValue with the key, then select with the original item for routing, and the trigger changes only when modelValue does. Items are strings, numbers or objects with a unique value, id or key and a label, title or name; an item can be disabled. On coarse pointers the list opens as a bottom sheet, with a filter for five or more items. In forced colours Highlight, HighlightText and bold weight mark the current workspace, and disabled controls use GrayText without fading. The option slot gets option, selected, query and highlight. Class and style go to the root, J3Select's other props and events act on it, and every other attribute goes to the trigger. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The listbox trigger: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3WorkspaceSwitcherItem[]` | No | — | Ordered entries to display. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `option` | `scope: { option: J3SelectItem; selected: boolean; query: string; highlight: (value: string \| number) => VNodeChild }` | Provide custom option content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3SelectItem` | Emits the chosen entry. |

## Tokens


## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
