# @j3w1/ui 5.0.0-alpha.0 — J3HoverCard

Theme 5.0.0-alpha.0 · Overlays > Floating

[Documentation](https://j3w1.github.io/theme/components/j3hovercard/)

Show a token, component or icon card when the reader pauses on its name.

## Example

```vue
<script setup lang="ts">
import { J3HoverCard, J3Stack, J3Text } from "@j3w1/ui";
</script>

<template>
  <J3HoverCard label="Token accent">
    <a href="#main">--accent</a>
    <template #card>
      <J3Stack :gap="4">
        <J3Text kind="strong" text="--accent" />
        <J3Text text="#f73f35 · primary action and open arrows" />
      </J3Stack>
    </template>
  </J3HoverCard>
</template>
```

## Usage

Hover for 300 ms, focus with Tab or tap to open. The card stays open while the pointer moves into it and closes 150 ms after it leaves, on Escape or on an outside tap. On phones it opens as a bottom sheet.

### Do and don't

- Do: Keep the trigger and the details reachable by keyboard.
- Don't: Keep the current state and keyboard focus visible.

### On phones

Tap the trigger to open the detail sheet. It stays open until you close it, tap outside or follow its link.

### Anatomy

Hover for 300 ms, focus with Tab or tap to open. The card stays open while the pointer moves into it and closes 150 ms after it leaves, on Escape or on an outside tap. On phones it opens as a bottom sheet.

## States

- The component has one state; the examples above show it.

## Keyboard

The wrapper adds no tab stop; put a native link or button in the default slot. Focusing the trigger opens the card immediately (0 ms) without moving focus, unless focus is being restored after Escape or Close. Pressing Escape during the hover delay cancels opening without spending the key; pressing Escape while open closes the card and restores focus to the trigger when focus was inside the trigger or card. The card is in the shared overlay stack: it takes Escape before a dialog or popover that holds it, wherever focus is in that dialog, and leaves Escape to a popover opened inside it. Leaving both trigger and card with focus closes an unpinned card after 150 ms, unless the pointer is still over either. On a coarse-pointer bottom sheet, opening focuses the Close button (preventScroll) and Close or Escape returns focus to the trigger without reopening.

## Accessibility

Renders a manual popover with role dialog named by label (default "Details") wrapping a J3ScrollArea so long content scrolls inside the card and never past the viewport. While open, attaches aria-describedby pointing to the card id on the trigger control (button, a, input or [tabindex], else the trigger wrapper) and removes it on close without placing invalid attributes on roleless spans. Only one J3HoverCard is open across a document at a time. On desktop (fine pointer), hovers open after delay (default 300 ms), moving the pointer into the card cancels the 150 ms leave grace, focus inside the trigger or card keeps it open after the pointer leaves, and the card anchors 6 px below its trigger (or 6 px above when below overflows and above fits), clamped to 8 px viewport margins with min-width min(200 px, viewport - 16 px) and max-width min(maxWidth, viewport - 16 px), never following the pointer; unpinned cards close when the trigger scrolls off-screen. On a coarse pointer or non-mouse tap, the first tap on a closed trigger prevents navigation and opens pinned as a bottom sheet over the v5 backdrop dim with a press-eating transparent scrim popover so tapping the dim closes the sheet without activating controls underneath, and the page does not scroll while the sheet is open; a tap on the trigger of a card that hover or focus opened pins it instead of following the link; a pinned card stays open across pointer leave, blur, scroll and in-card controls until dismissed by Close, Escape, an outside or scrim tap, following a link inside the card, opening another J3HoverCard, disabled becoming true, or unmount/deactivation. Uses v5 canvas, 1 px v5 active border on desktop (v5 control border on the sheet), v5 text, v5 heading titles, v5 bright links and D-061 12 / 18 px mono typography, with 140 ms fade and 4 px rise in and 100 ms fade out disabled under prefers-reduced-motion and J3Provider motion reduce. Supports uncontrolled and v-model:open usage, exposes show() and hide(), and keeps SSR/hydration parity by initializing sheet false on the server, where an initially open card is an empty span, so it may sit in a paragraph; its content is drawn once mounted. width limits the card only until it is placed; maxWidth limits the placed card, as in v1.38. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (on the phone sheet, when open): J3Button's ring.
- The card's scroll area viewport, when open and its content scrolls (tabindex 0): J3ScrollArea's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `label` | `string` | No | — | Visible or accessible name of the control. |
| `delay` | `number` | No | `300` | Delay before the detail appears, in milliseconds. |
| `width` | `number` | No | `300` | Width or size preset. |
| `maxWidth` | `number` | No | `420` | Maximum width in pixels. |
| `disabled` | `boolean` | No | `false` | Keep the card closed. |
| `open` | `boolean` | No | — | Parent value for open. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | The content that shows the card on hover, focus or tap. |
| `card` | `scope: { close: () => void }` | Provide custom card content. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `show` | — | `void` | Open the detail panel. |
| `hide` | — | `void` | Close the detail panel. |

## Tokens

- `--color-v5-active`
- `--color-v5-backdrop`
- `--color-v5-bright`
- `--color-v5-canvas`
- `--color-v5-control`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-link`
- `--color-v5-text`
- `--hair`
- `--v5-motion-motion-ease`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-gap`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-mono`

## Related

- [J3Dialog](https://j3w1.github.io/theme/components/j3dialog/)
- [J3ConfirmDialog](https://j3w1.github.io/theme/components/j3confirmdialog/)
- [J3Drawer](https://j3w1.github.io/theme/components/j3drawer/)
- [J3ShortcutsDialog](https://j3w1.github.io/theme/components/j3shortcutsdialog/)
- [J3Tooltip](https://j3w1.github.io/theme/components/j3tooltip/)
- [J3Popover](https://j3w1.github.io/theme/components/j3popover/)
