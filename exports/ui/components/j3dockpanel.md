# @j3w1/ui 5.8.1 — J3DockPanel

Theme 5.8.1 · Overlays > Dialogs

[Documentation](https://j3w1.github.io/theme/components/j3dockpanel/)

Inspect details beside the page without floating over content.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DockPanel, J3Stack, J3Text } from "@j3w1/ui";

const open = ref(true);
</script>

<template>
  <div class="dock-demo">
    <div class="dock-demo-main">
      <J3Stack :gap="8">
        <J3Text kind="small" text="Main workspace content shrinks beside the docked panel." />
        <J3Button style="justify-self: start" @click="open = !open">
          {{ open ? "Close inspector" : "Open inspector" }}
        </J3Button>
      </J3Stack>
    </div>
    <J3DockPanel v-model:open="open" title="Inspector" mode="docked" :width="280">
      <J3Text kind="small" text="Full-height docked surface on true black with zero margin." />
      <template #footer="{ close }">
        <J3Button variant="tertiary" @click="close">Done</J3Button>
      </template>
    </J3DockPanel>
  </div>
</template>

<style scoped>
.dock-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  min-block-size: 240px;
  border: var(--v5-size-hair) solid var(--color-v5-divider);
  background: var(--color-v5-canvas);
}

.dock-demo-main {
  padding: var(--v5-size-panel-padding);
  min-inline-size: 0;
}
</style>
```

## Usage

Dock the panel in your layout grid so page content shrinks beside it. On narrower screens it fills the content area beside the rail or takes the full screen with zero margin.

### Do and don't

- Do: Use J3DockPanel for non-modal inspectors and detail panes that sit beside the workspace.
- Don't: Don’t repeat the navigation rail's buttons inside a docked panel, and don’t add outer margins or shadows.

### On phones

Takes the full screen with zero margin and a Back button in the header. Escape closes and returns focus.

### Anatomy

1. **Header** holds the title, optional actions, and Close (or Back on narrow screens).
2. **Body** scrolls inside a quiet J3ScrollArea.
3. **Footer** anchors optional actions at the bottom.

## States

- Docked right
- Docked left

## Keyboard

While closed, the panel adds no tab stop; open it via v-model:open (or the exposed open() and close() methods). Opening moves focus to the panel (tabindex -1) without scrolling. Tab moves through header actions, the Close or Back button, body controls and footer actions in source order. Pressing Escape closes the panel unless persistent, an open modal dialog, or an open popup inside the panel handles it first. Closing returns focus to the element that was focused before opening.

## Accessibility

A full-height docked side panel with zero margin, zero shadow, square corners and true-black v5 canvas. In docked mode (>= 1024 px) it renders in normal document flow as role="complementary" beside the page content so the content shrinks beside it, separated by a quiet 1 px v5 divider hairline on its inner edge, with a header title, optional title-extra and header-actions slots, a tertiary Close J3IconButton, a J3ScrollArea body and an optional footer. When room narrows, right panels switch to content-fill (600-1023 px, filling the content area beside railOffset) and narrow viewports (< 600 px, or < 1024 px on the left) switch to full-screen with zero margin, exposing role="dialog", aria-modal="true" and a tertiary Back J3Button. Reduced motion disables slide-in animations; forced colours draw CanvasText borders. Selection follows the provider and defaults to on for content.

## Focus ring

- The panel surface, focused programmatically on open (tabindex -1): no ring, as a programmatic focus target.
- The close button (when open in docked mode): J3Button's ring.
- The body scroll area viewport, when the content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | `"Details"` | Heading for the content. |
| `side` | `"right" \| "left"` | No | `"right"` | Edge the panel docks to: right (default) or left. |
| `width` | `number \| string` | No | `400` | Preferred docked width in pixels or a CSS length (capped at 540 px on the right and 320 px on the left). |
| `mode` | `"auto" \| "docked" \| "content-fill" \| "fullscreen"` | No | `"auto"` | Layout mode: auto switches docked (>= 1024 px), content-fill (600-1023 px right), and fullscreen (< 600 px). |
| `railOffset` | `number` | No | `0` | Inline-start offset in pixels reserved for J3NavRail in content-fill mode. |
| `persistent` | `boolean` | No | `false` | Keep the panel open on Escape. The Close or Back button still works. |
| `backLabel` | `string` | No | `"Back"` | Label on the Back button shown in content-fill and fullscreen modes. |
| `closeLabel` | `string` | No | `"Close panel"` | Accessible label for the Close icon button in docked mode. |
| `scrollKey` | `string` | No | — | Remember scroll position per history entry in the panel body. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |
| `title-extra` | — | Optional badge or tag beside the panel title. |
| `header-actions` | `scope: { close: () => void }` | Add actions to the header before the Close button. |
| `footer` | `scope: { close: () => void }` | Optional footer row anchored at the bottom of the panel. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `open` | — | `void` | Ask the parent to open the panel through v-model:open. |
| `close` | — | `void` | Ask the parent to close the panel through v-model:open. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-divider`
- `--color-v5-text`
- `--j3-dock-panel-rail-offset`
- `--radius-none`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-regular`
- `--v5-size-hair`

## Related

- [J3NavRail](https://j3w1.github.io/theme/components/j3navrail/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3Panel](https://j3w1.github.io/theme/components/j3panel/)
- [J3Splitter](https://j3w1.github.io/theme/components/j3splitter/)
