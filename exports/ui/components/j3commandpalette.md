# @j3w1/ui 5.8.1 — J3CommandPalette

Theme 5.8.1 · Navigation > Commands

[Documentation](https://j3w1.github.io/theme/components/j3commandpalette/)

Search commands and urgent items from one keyboard entry point.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3CommandPalette, type J3CommandPaletteItem } from "@j3w1/ui";

const visible = ref(false);
const picked = ref("");
const orders: J3CommandPaletteItem[] = [
  { value: "R14", label: "Red labels" },
  { value: "R15", label: "Packing slips" },
  { value: "R16", label: "Shelf markers" },
  { value: "R17", label: "Return labels" },
  { value: "R18", label: "Receipt rolls" },
];

function open(item: J3CommandPaletteItem): void {
  picked.value = typeof item === "object" ? String(item.label) : String(item);
}
</script>

<template>
  <J3Button @click="visible = true">Open preview</J3Button>
  <J3CommandPalette v-model:open="visible" title="Open an order" :items="orders" @select="open" />
  <small v-if="picked" role="status">{{ picked }}</small>
</template>
```

## Usage

Open to see items needing you first. Press Tab to narrow by scope, arrow keys to move, Enter to open and Escape to close.

### Do and don't

- Do: Keep command labels verb-first (“Toggle terminal”, “Copy tokens”) and show shortcut keycaps.
- Don't: Don’t use command palette for long multi-field forms (use J3Dialog or J3Drawer).

### On phones

Search takes the full screen with tappable scope chips above scrolling results.

### Anatomy

1. **Search** filters commands by name and purpose.
2. **Results** keep the command name visible. Long descriptions end with an ellipsis.
3. **Shortcuts** use one keycap per key. Set `shortcut` on the command item.

## States

- Active match
- Empty results

## Keyboard

While closed, the palette adds no tab stop; open it from your own trigger or shortcut via v-model:open. Opening opens a modal dialog and moves focus to the search combobox. Type to filter; ArrowDown and ArrowUp move through enabled results with wrapping while Home, End, ArrowLeft and ArrowRight edit the query; Enter selects the active option and closes; Escape, clicking the backdrop or activating Close closes the dialog and returns focus to the element that was focused before opening. The page behind does not scroll while the palette is open, and a press that began inside it and ends on the backdrop does not close it. Tab cycles within the dialog: the Close button draws a 1 px solid v5 focus ring 2 px outside its edge, the Clear button draws a 1 px solid v5 focus ring 1 px inside its edge, the search box highlights its border in v5 active red while the input shows no outline, and an overflowing results list draws J3ScrollArea's 1 px solid v5 focus ring 3 px inside its viewport.

## Accessibility

Renders a native modal dialog opened in the top layer via showModal() (aria-modal true, named by its heading, defaulting to "Commands") inside the provider tree so reduced motion and language inherit natively, on v5 canvas with a 1 px v5 control frame over color.v5.backdrop, opening 12 dvh from the top on desktop and taking the full viewport with zero border and a sticky footer on coarse-pointer phones. The search input exposes role combobox with aria-expanded true, aria-autocomplete list, aria-controls pointing to the results listbox and aria-activedescendant pointing to the active option (omitted when empty), plus a formatted match count and an optional Clear button when the query is non-empty. Results scroll inside J3ScrollArea (named "Search results") with role listbox (named "Results"), omitting disabled items, matching across label, tags, details and group with accent-folded direct matches and fuzzy fallback, highlighting matched characters in bold v5 heading ink, grouping adjacent items under uppercase v5 subtle headings with counts, showing leading 14 px icons only when items supply an icon (with no fallback check mark so labels never move), truncating details with an ellipsis while keeping command names visible, and rendering validated item.shortcut arrays (up to four individual key names, or deprecated item.keys strings) as compact 16 px keycaps. Empty results announce "No matches. Try a shorter search." in a role status paragraph. A footer legend shows quiet J3Kbd hints for Move, Open and Close. Under forced colours, the focused search box border and focus rings use Highlight and the active option uses Highlight and HighlightText. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (when open): 1 px solid v5 focus red, 2 px outside its edge.
- The search combobox (when open): 1 px solid v5 active red border on the search box (no outline on the input).
- The clear button (when open with a query): 1 px solid v5 focus red, 1 px inside its edge.
- The body scroll area viewport, when the modal is shorter than its content (tabindex 0): J3ScrollArea's ring.
- The results scroll area viewport, when results overflow (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `items` | `readonly J3CommandPaletteItem[]` | No | — | Commands with a label or title, details, group, icon, tags and an optional shortcut: a list of up to four key names, such as ["Ctrl", "C"]. |
| `scopes` | `readonly J3CommandPaletteScope[]` | No | — | — |
| `createLabel` | `string \| ((query: string) => string)` | No | — | — |
| `digitShortcuts` | `boolean` | No | `false` | — |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `scope: { item: J3CommandPaletteItem }` | Provide custom item content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `select` | `item: J3CommandPaletteItem` | Emits the chosen entry. |
| `create` | `query: string` | — |

## Tokens

- `--color-v5-active`
- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--color-v5-title-line`
- `--v5-motion-motion`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-motion-quick`
- `--v5-size-check-slot`
- `--v5-size-control-height`
- `--v5-size-hair`
- `--v5-size-option-height`
- `--v5-size-option-inset`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-16`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-font-ui`
- `--v5-type-leading-reading`
- `--v5-type-leading-ui`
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
