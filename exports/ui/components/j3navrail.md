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
const items: J3NavRailItem[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "inbox", label: "Inbox", icon: "inbox", badge: 3, badgeTooltip: "3 waiting" },
  { id: "work", label: "Work", icon: "work" },
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "agents", label: "Agents", icon: "agents" },
];
const utilities: J3NavRailItem[] = [
  { id: "settings", label: "Settings", icon: "gear" },
];
</script>

<template>
  <div class="rail-demo">
    <J3NavRail v-model="active" :items="items" :utility-items="utilities" mode="wide" />
    <div class="rail-demo-main">
      <J3Text kind="small" :text="`Current destination: ${active}`" />
    </div>
  </div>
</template>

<style scoped>
.rail-demo {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  min-block-size: 320px;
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

Place J3NavRail in the first column of the workspace grid. Thin red lines separate buttons; hover brightens ink on pure black; active fades in a soft dark tint with white text that never shifts.

### Do and don't

- Do: Keep one icon and one short word inside each rail button, and pin secondary tools in utilityItems.
- Don't: Don’t add boxed tiles, a coloured side line, or a More overflow button.

### On phones

Becomes a 52 px horizontal scrollable bottom strip with scroll cues and a slim thumb, keeping every destination reachable with no More entry.

### Anatomy

1. **Primary list** fills the rail height with thin red separators between buttons.
2. **Utility group** pins secondary items at the bottom (or trailing end on phones).
3. **Attention badge** shows a positive count in the corner without shifting the label.

## States

- Wide rail (76 px)
- Fold rail (60 px)
- Phone bottom strip (52 px)

## Keyboard

Each enabled destination button or link is a tab stop in source order. Enter and Space activate the focused destination (links follow their href or vue-router destination on plain left click). Disabled destinations are skipped by Tab and ignore activation. On keyboard focus, each button and horizontal scroll cue draws a 1 px solid v5 focus ring 2 px inside its edge, never after a mouse press.

## Accessibility

Renders a nav landmark named by label ("Workspace navigation" by default) on true-black v5 canvas with thin red separator lines between buttons and along the outer edge. Each button holds both its J3Icon and word label inside one cell (no boxed tiles). Resizes automatically with viewport width: wide (>= 1280 px, 76 px rail, 22 px icons), tablet (>= 900 px, 68 px rail, 20 px icons), fold (>= 600 px, 60 px rail, 19 px icons), and bottom (< 600 px, 52 px tall horizontal scrollable strip with scroll cues and a 2 px scroll thumb, keeping every destination reachable with no "More" entry). Hover keeps pure black and brightens icon and word to v5 heading with no tint and no side line; the active destination sets aria-current="page", fades in a soft dark red tint, brightens to v5 heading with zero horizontal text shift, scales the icon slightly (off under reduced motion), and draws no coloured side line (D-106). Optional utilityItems pin to the bottom of the rail or trail in the phone strip; positive badges draw a corner attention counter and fold into the button's aria-label. Under forced colours, separators use CanvasText, focus rings use Highlight, and the active item uses Highlight and HighlightText. Selection follows the provider and defaults to off for chrome.

## Focus ring

- An enabled destination button or link: 1 px solid v5 focus red, 2 px inside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `J3NavRailItem[]` | No | — | Primary destinations shown in the vertical rail or horizontal phone strip. |
| `utilityItems` | `J3NavRailItem[]` | No | — | Secondary utility destinations pinned at the bottom of the rail or trailing in the phone strip. |
| `modelValue` | `string \| number` | No | — | Parent value for modelValue. |
| `label` | `string` | No | `"Workspace navigation"` | Visible or accessible name of the control. |
| `mode` | `"auto" \| "wide" \| "tablet" \| "fold" \| "bottom"` | No | `"auto"` | Layout mode: auto switches wide (>= 1280), tablet (>= 900), fold (>= 600), and bottom (< 600). |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3NavRailItem; active: boolean; mode: "wide" \| "tablet" \| "fold" \| "bottom" }` | Replace the icon and word inside a destination button. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| number` | Write the new value to modelValue. |
| `select` | `item: J3NavRailItem` | Emits the chosen entry. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-edge`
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
