# @j3w1/ui 5.0.0-alpha.0 — J3Menu

Theme 5.0.0-alpha.0 · Navigation > Commands

[Documentation](https://j3w1.github.io/theme/components/j3menu/)

Offer commands from a trigger that has a clear action name.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Menu, type J3MenuEntry, type J3MenuItem } from "@j3w1/ui";

// The layers icon is in the full icon set, which draws in an app that installs the kit: app.use(J3w1UI).
const items: J3MenuEntry[] = [
  { label: "New file", value: "new", icon: "plus", keys: ["N"] },
  { label: "Duplicate", value: "duplicate", icon: "copy", keys: ["D"] },
  { label: "Export as", value: "export", icon: "layers", submenu: true },
  { divider: true },
  { label: "Archive (locked)", value: "archive", icon: "lock", disabled: true },
  { label: "Delete", value: "delete", icon: "close", danger: true },
];
const last = ref("");
function onSelect(item: J3MenuItem) {
  last.value = item.label;
}
</script>

<template>
  <J3Cluster>
    <J3Menu label="File" :items="items" @select="onSelect" />
    <small role="status">{{ last }}</small>
  </J3Cluster>
</template>
```

## Usage

Use arrows and Home or End to browse enabled items. Enter chooses one item and Escape restores trigger focus.

### Do and don't

- Do: Put destructive items last after a 1 px divider.
- Don't: Don’t use J3Menu for form selection; use J3Select.

### On phones

Commands appear in a bottom sheet, with related rows together.

### Anatomy

1. **Trigger** shows a rose chevron that turns red when the menu opens.
2. **Rows** pair each action with an optional icon or shortcut.

## States

- Hover (#0d0707 lift)
- Disabled (38%)

## Keyboard

Tab reaches the trigger button. Enter, Space, Arrow Down or Arrow Up opens the menu (Arrow Up focuses and reveals the last enabled item). Inside the menu, Arrow Down / Arrow Right and Arrow Up / Arrow Left wrap through enabled items, Home and End jump to the first and last enabled item, disabled items are skipped, Enter and Space activate the focused command (including link items on Space), Escape closes the menu and returns focus to the trigger, and Tab closes the menu (including empty or all-disabled menus) once focus leaves the panel for the next or previous page control; with the filter shown, Tab can first move between the controls inside the panel, which stays open. The scrolling list adds no extra tab stop. Filter options appears when searchable is true or a coarse-pointer sheet has at least five entries. Opening the sheet leaves the input unfocused. In the filter, Arrow Down focuses the first enabled match, Enter activates it and Escape clears a nonempty query before closing on a second press.

## Accessibility

Opens a role menu list of role menuitem commands and role separator dividers through the shared J3Popover: anchored to the trigger on desktop (joining framed triggers, 2 px clear of frameless triggers, flipping above to stay in view, its rows capped at min(240 px, 48 dvh) inside an embedded J3ScrollArea under any filter) and a bottom sheet over the v5 backdrop dim on coarse pointers. The default trigger is a J3Button (at the secondary level a black fill in a 1 px v5 structure frame, also under the pointer, with a v5 text label) with aria-haspopup menu, aria-expanded and aria-controls naming the menu while it has rows; a default slot replaces the trigger with toggle, open and controls, and needs aria-haspopup and aria-expanded on its own control. Development builds warn when neither label nor a default trigger slot is given. Items carry label, optional value (defaulting to label), disabled (native disabled and aria-disabled, 38 % opacity, not-allowed cursor, no hover lift), icon (14 px J3Icon in a 16 px leading slot shown only when at least one item has an icon or check), href (validated by the safe link rule; external http(s) links open in a new tab with noopener noreferrer, draw the external arrow right after the label and add " (opens in a new tab)" to the name, refused schemes render as a button), danger (v5 danger ink), keys (16 px J3Kbd caps), checked (check icon and bold heading ink), submenu (aria-haspopup menu and trailing 12 px chevron) and count (written as 1,200 in every locale, in 11 / 16 px v5 caption muted ink). Dividers are a 1 device-pixel v5 line (--v5-size-hair). Rows are 24 px tall with 4 / 8 px padding, 4 px gap, 11.5 px mono text on a 16 px line, v5 hover (#0d0707) lift with v5 heading text under a hovering pointer, and v5 selected (#140808) fill with a 1 px solid v5 focus ring 1 px inside the row (-1 px) on keyboard focus. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The default trigger: J3Button's ring.
- A menu item (roving tabindex): 1 px solid v5 focus red, 1 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly (string \| J3MenuItem \| J3MenuDivider)[]` | Yes | — | Ordered entries to display. |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `open` | `boolean` | No | — | Parent value for open. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `variant` | `"primary" \| "secondary" \| "tertiary" \| "danger"` | No | `"secondary"` | Choose a visual treatment. |
| `icon` | `string` | No | — | Registered icon name. |
| `searchable` | `boolean` | No | `false` | Allow filtering the available choices. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | `scope: { toggle: () => void; open: boolean; controls: string \| undefined }` | Replace the default trigger button with your own control. |
| `item` | `scope: { item: J3MenuItem; disabled: boolean }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `item: J3MenuItem` | Emits the chosen entry. |
| `update:open` | `open: boolean` | Write the new value to open. |

## Tokens

- `--color-v5-bright`
- `--color-v5-danger`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-icon`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-selected`
- `--color-v5-structure`
- `--color-v5-text`
- `--font-weight-bold`
- `--font-weight-regular`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-size-check-slot`
- `--v5-size-hair`
- `--v5-size-link-icon-gap`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-2`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-ui`
- `--v5-type-mono`

## Related

- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3WorkspaceSwitcher](https://j3w1.github.io/theme/components/j3workspaceswitcher/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3SkipLink](https://j3w1.github.io/theme/components/j3skiplink/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
- [J3Breadcrumbs](https://j3w1.github.io/theme/components/j3breadcrumbs/)
- [J3Pagination](https://j3w1.github.io/theme/components/j3pagination/)
- [J3Toolbar](https://j3w1.github.io/theme/components/j3toolbar/)
