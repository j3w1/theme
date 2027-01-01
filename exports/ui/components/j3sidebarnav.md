# @j3w1/ui 5.7.0 — J3SidebarNav

Theme 5.7.0 · Navigation > App shell

[Documentation](https://j3w1.github.io/theme/components/j3sidebarnav/)

Navigate a set of destinations with one current item.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3SidebarNav, type J3SidebarNavGroup, type J3SidebarNavValue } from "@j3w1/ui";

const page = ref<J3SidebarNavValue>("Overview");
const sections: J3SidebarNavGroup[] = [
  {
    id: "work", label: "Workspace", icon: "folder", items: [
      { caption: "Reports" },
      { label: "Overview", value: "Overview" },
      { label: "Releases", value: "Releases", count: 3 },
      { label: "Billing", value: "Billing", disabled: true },
    ],
  },
  { id: "account", label: "Settings", open: false, items: ["Profile", "Keys"] },
];
</script>

<template>
  <!-- Give a long nav a height to scroll it, and a scroll-key to keep its place per history entry. -->
  <J3SidebarNav v-model="page" label="Workspace" :groups="sections" />
</template>
```

## Usage

Use items for a flat list or groups for nested sections. Give groups stable IDs. Links follow href. The model updates before select returns the original item. Use the item slot for custom content. Give it a scrollKey to keep the scroll position and the open groups per history entry. Open groups need a browser with the Navigation API; elsewhere a new mount starts from the defaults with the current item's branch open.

### Styling hooks

In a flat list, `--j3-sidebar-nav-icon-gap` overrides the gap between a leading `J3Icon` and its label (defaults to `--v5-size-control-icon-gap`, 8 px; 0 px without an icon).

### Do and don't

- Do: Keep group labels short and expand the group containing the active route.
- Don't: Don’t nest 3+ levels of collapsible accordions in the sidebar.

### On phones

Place the same navigation in a drawer with one scroll area. Share a scrollKey across layouts to keep the scroll position and the open groups on close. Escape collapses the nearest group or closes the drawer.

### Anatomy

1. **Items** pair a destination with an optional icon and count.
2. **Current page** uses a raised surface and a bold label.

## States

- Active row
- Hover (#0d0707 lift)
- Disabled (38%)

## Keyboard

Tab moves through every visible item and group title in order; there is no roving focus and no arrow-key movement. Enter or Space on a group title opens or closes the group; Enter follows a link item and Enter or Space chooses a button item. Escape inside an open enabled group closes it and returns focus to its title; a disabled group stays inert and lets Escape bubble to the nearest enabled ancestor. A disabled item or title is skipped.

## Accessibility

A nav landmark named by label ("Pages" when unset). The first item matching the current value has aria-current="page". The rows of a closed group are drawn when it is first opened and stay after that; until then its aria-controls points at the empty, hidden container. Items with an href are real links (an absolute http or https link opens in a new tab, draws the external arrow right after the label and adds " (opens in a new tab)" to the name, also around an item slot; a refused URL, such as javascript:, makes the item a button). Items also accept a vue-router to location without importing vue-router: when the app installs $router (globalProperties.$router), an item with to renders an anchor whose href comes from router.resolve(to).href, and a plain unmodified left click prevents the default and calls router.push(to) while modified clicks stay native; without a router, a safe string to renders a native anchor while an unsafe string or object location renders a button (object locations warn in development); href wins when both href and to are given. Other items are native buttons. Group titles follow the disclosure-navigation pattern: native buttons with aria-expanded and aria-controls naming their rows, which are hidden while closed. Choosing an item updates v-model (unbound, the nav keeps its own current item; clearing a bound v-model leaves no item current) and then emits select with the original item; a disabled item does nothing, and a link opened with a modifier key stays native and changes nothing. A top-level group starts open and a nested one closed unless its open says otherwise, and the current item's branch opens when its branch changes. The item slot replaces an item's content. A flat list (items) is at least 168 px wide and as wide as its widest row, in a 1 px v5 track frame on the v5 canvas with 6 px above and below; rows are 24 px, 12 px text on an 18 px line in v5 text, 26 px from the start and 10 px from the end; a count ends its row in an 18 px pill, v5 heading at 11 px on v5 latest-count. The current row is v5 heading 700 on the v5 hover lift, a hovered row takes the same lift in v5 heading 400, and a disabled row fades to v5.state.disabled-opacity with no lift. Under a coarse pointer (phones) the rows sit 4 px apart; no size changes. A list of groups has 8 px above and 16 px below and 4 px under each group, with 28 px rows: a title in v5 rose 700 at 11.5 px (v5.type.font-ui) with an optional 12 px icon in v5 active, a count in v5 subtle at 11 px and a 12 px solid arrow, v5 muted while closed and v5 active turned a quarter while open (a nested title starts with its arrow, always v5 active, 28 px in); items 32 px in (48 px in a nested group) with an optional icon and count; captions in v5 subtle 700 at 10 px upper case with 0.1em tracking. The arrow turns over v5.motion-fast, at once under reduced motion, and mirrors right to left. Hover and press lift any row to v5 hover in v5 heading. The keyboard focus ring is 1 px solid v5 focus, 2 px outside a flat row and 3 px inside a grouped row or title. Only a list of groups scrolls (give the nav or its container a height): through v-j3-scroll, with the j3w1 bar. Memory is by scrollKey only: with one, the scroll position is kept per history entry under that key and restored on Back, Forward and reload, through the same memory and key rules as J3ScrollArea and J3Panel, one mounted holder per key, and kept across an in-place refresh while refreshing is set. The open groups are kept per history entry too, in the document and in that entry's Navigation API state, beside the app's own fields; history.state and web storage are not used for them. The current item is kept with them: coming back with that same item in the same group shows the groups exactly as they were left, its own group included, and any other item, or one that moved to another group, opens its branch. After Back or Forward the nav waits up to half a second for the router to set the item, and then opens the branch of the item it has. An app that sets the item before it navigates, or a nav without modelValue whose link leads to another document, leaves the next item on the page being left, so on return the current item's branch opens there. A push starts with the groups that are shown and opens the current item's branch; a native link to another place on the same page changes nothing. A browser without the Navigation API remembers no open groups: a new mount starts from the defaults with the current item's branch open. An app that calls navigation.updateCurrentEntry should copy the existing fields, or a reload before the next change loses the groups. When Back or Forward closes the group that holds focus, focus moves to that group's title, or to the nav if the title is disabled. Without a remembered position a new page or deep link brings the current item into view by the smallest scroll. A nav that is all a J3ScrollArea holds scrolls that area instead; a place the area remembers wins, and an area with other content is left alone. When colours are forced, the current row is Highlight with HighlightText and the arrows are ButtonText. There is no memoryKey or remember prop: scrollKey keeps the scroll position and the open groups. Selection follows the provider and defaults to off for chrome.

## Focus ring

- An item of a flat list (items): 1 px solid v5 focus red, 2 px outside its edge.
- An item in a group: 1 px solid v5 focus red, 3 px inside its edge.
- A group's title, the button that opens and closes it: 1 px solid v5 focus red, 3 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `J3SidebarNavItem[]` | No | — | Flat list of links or buttons. A disabled entry cannot navigate. |
| `groups` | `J3SidebarNavGroup[]` | No | — | Sections with id, label, optional icon, open, count and nested items. A caption row has only caption. Groups replace items. |
| `label` | `string` | No | `"Pages"` | Visible or accessible name of the control. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `scrollKey` | `string` | No | — | Remember the scroll position for each history entry under this key. Without a key, nothing is kept. |
| `refreshing` | `boolean` | No | `false` | Set while replacing items or groups in place to keep the scroll position until the refreshed content is back. It has an effect only with a scrollKey. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3SidebarNavItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3SidebarNavItem` | Returns the original item after updating the model. Modified link clicks stay native. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-latest-count`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-track`
- `--j3-sidebar-nav-icon-gap`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-control-height`
- `--v5-size-control-icon-gap`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-24`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
- [J3Disclosure](https://j3w1.github.io/theme/components/j3disclosure/)
