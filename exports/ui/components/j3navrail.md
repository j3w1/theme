# @j3w1/ui 5.8.1 — J3NavRail

Theme 5.8.1 · Navigation > App shell

[Documentation](https://j3w1.github.io/theme/components/j3navrail/)

Switch top-level destinations from an icon-and-word rail that resizes with the screen.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3NavRail, J3Text, type J3NavRailItem, type J3NavRailValue } from "@j3w1/ui";

const active = ref<J3NavRailValue>("inbox");
const lastAction = ref("Ready");
const items: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", needsYou: 3, markTooltip: "3 need you" },
  { id: "work", label: "Work", icon: "work", working: 2 },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "checks", label: "Checks", icon: "agents", failed: 1 },
];
const utilities: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];
</script>

<template>
  <div class="rail-demo">
    <J3NavRail
      v-model="active"
      :items="items"
      :utility-items="utilities"
      mode="wide"
      search-shortcut="Ctrl+K"
      reorderable
      @search="lastAction = 'Search opened'"
      @reorder="lastAction = 'Order updated'"
    />
    <div class="rail-demo-main">
      <J3Text kind="small" :text="`Current destination: ${active} · ${lastAction}`" />
    </div>
  </div>
</template>

<style scoped>
.rail-demo {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  min-block-size: 360px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.rail-demo-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
```

## Usage

Place J3NavRail in the first column of the workspace grid. Thin red lines separate buttons; hover brightens ink; active fades in a soft dark tint without moving text. Add searchShortcut for a top Search button in rail modes, and reorderable with optional storage to let people arrange destinations.

### Do and don't

- Do: Keep one icon, one short word and at most one live mark per button, and pass storage when you want button order remembered per device.
- Don't: Don’t add boxed tiles, a coloured side line, or a More overflow button.

### On phones

Becomes a 52 px horizontal scrollable bottom strip with non-overlapping scroll cues and optional button reordering, keeping search in the page header.

### Anatomy

1. **Search button** sits at the top of vertical rail modes when searchShortcut is set and reveals the shortcut on hover or focus.
2. **Primary list** fills the rail height with thin red separators and supports optional drag or Alt+Arrow reordering.
3. **Utility group** pins secondary items at the bottom (or trailing end on phones).
4. **Live mark** shows one urgent indicator per button (red failed, orange needs-you, or moving yellow working dots).

## States

- Wide rail (76 px)
- Fold rail (60 px)
- Phone bottom strip (52 px)

## Keyboard

Each enabled destination button or link (and the optional top Search button in rail modes) is a tab stop in source order. Enter and Space activate the focused destination (links follow their href or vue-router destination on plain left click). Disabled destinations are skipped by Tab and ignore activation. When reorderable is true, Alt+ArrowUp/ArrowLeft moves a primary item earlier, Alt+ArrowDown/ArrowRight moves it later, Alt+Home/Alt+End jumps to the first or last slot, focus stays on the moved button, and Escape cancels an active pointer drag. On keyboard focus, each button and horizontal scroll cue draws a 1 px solid v5 focus ring 2 px inside its edge, never after a mouse press.

## Accessibility

Renders a nav landmark named by label ("Workspace navigation" by default) on true-black v5 canvas with thin red separator lines between buttons and along the outer edge. Each button holds both its J3Icon and word label inside one cell (no boxed tiles). Resizes automatically with viewport width: wide (>= 1280 px, 76 px rail, 22 px icons), tablet (>= 900 px, 68 px rail, 20 px icons), fold (>= 600 px, 60 px rail, 19 px icons), and bottom (< 600 px, 52 px tall horizontal scrollable strip with non-overlapping scroll cues, keeping every destination reachable with no "More" entry). Hover keeps pure black and brightens icon and word to v5 heading with no tint and no side line; the active destination sets aria-current="page", fades in a soft dark red tint, brightens to v5 heading with zero horizontal text shift, scales the icon slightly (off under reduced motion), and draws no coloured side line. Each button shows at most one live mark in urgency order (failed danger count > needs-you/badge orange attention count > working 2 x 4 moving gold dots locked to one clock and still under reduced motion) and folds its description into aria-label. Setting searchShortcut adds a top Search button in vertical rail modes that swaps its label to the shortcut on hover or keyboard focus without shifting text, while phones omit it so search stays in the page header. When reorderable is true, primary buttons support pointer drag and keyboard reordering on both desktop and phone with polite status announcements and optional app-supplied storage (never touching browser storage on import). Optional utilityItems pin to the bottom of the rail or trail in the phone strip. Under forced colours, separators and marks use CanvasText, focus rings use Highlight, and the active item uses Highlight and HighlightText. Selection follows the provider and defaults to off for chrome.

## Focus ring

- An enabled destination button or link: 1 px solid v5 focus red, 2 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `J3NavRailItem[]` | No | — | Primary destinations shown in the vertical rail or horizontal phone strip. Each item can carry failed, needsYou/badge, or working marks; the most urgent wins. |
| `utilityItems` | `J3NavRailItem[]` | No | — | Secondary utility destinations pinned at the bottom of the rail or trailing in the phone strip. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | `"Workspace navigation"` | Visible or accessible name of the control. |
| `mode` | `"auto" \| "wide" \| "tablet" \| "fold" \| "bottom"` | No | `"auto"` | Layout mode: auto switches wide (>= 1280), tablet (>= 900), fold (>= 600), and bottom (< 600). |
| `searchShortcut` | `string` | No | — | Optional shortcut text (such as Ctrl+K) that shows a top Search button in rail modes; closed phones keep search in the page header. |
| `searchLabel` | `string` | No | `"Search"` | Label for the top Search button in vertical rail modes. |
| `reorderable` | `boolean` | No | `false` | Allow pointer drag and keyboard (Alt+Arrow, Alt+Home, Alt+End) reordering of primary items on desktop and phone. |
| `order` | `(string \| number)[]` | No | — | Controlled order of primary item ids (v-model:order). |
| `storage` | `J3StorageInput` | No | — | Optional app-supplied storage (or lazy getter) to remember item order per device. |
| `storageKey` | `string` | No | `"j3-nav-rail-order"` | Storage key used when saving item order. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3NavRailItem; active: boolean; mode: "wide" \| "tablet" \| "fold" \| "bottom" }` | Replace the icon and word inside a destination button. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3NavRailItem` | Emits the chosen entry. |
| `search` | — | — |
| `update:order` | `order: (string \| number)[]` | — |
| `reorder` | `order: (string \| number)[]` | — |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-text`
- `--j3-nav-rail-sep`
- `--j3-nav-rail-w`
- `--v5-size-hair`
- `--v5-type-mono`

## Related

- [J3DockPanel](https://j3w1.github.io/theme/components/j3dockpanel/)
- [J3SidebarNav](https://j3w1.github.io/theme/components/j3sidebarnav/)
- [J3AppBar](https://j3w1.github.io/theme/components/j3appbar/)
- [J3Tabs](https://j3w1.github.io/theme/components/j3tabs/)
