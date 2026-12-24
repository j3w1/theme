# @j3w1/ui 5.0.0-alpha.0 — J3ImageViewer

Theme 5.0.0-alpha.0 · Documents and media > Viewers

[Documentation](https://j3w1.github.io/theme/components/j3imageviewer/)

Inspect photos and receipts with wheel, pinch and double-tap zoom, drag pan with inertia, a zoomed minimap, rotate, swipe navigation and an info panel.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3ImageViewer, type J3ImageViewerItem } from "@j3w1/ui";
import cartons from "./assets/carton-photo.svg";
import cover from "./assets/document-pdf.svg";
import receipt from "./assets/document-receipt.svg";

const images: J3ImageViewerItem[] = [
  {
    id: "img-1",
    title: "Carton lot HL-14 · Bay 4 intake",
    src: cartons,
    alt: "Warehouse carton lot HL-14 outline with 42 cartons tag",
    meta: {
      Dimensions: "1,920 × 1,260 px", Size: "318 KB", Format: "JPG (simulated)",
      Captured: "Dec 14 · 14:02", Source: "North Pier Bay 4", Redaction: "None required",
    },
  },
  {
    id: "img-2",
    title: "Receipt R12 · Bank credit slip",
    src: receipt,
    alt: "Incoming bank credit slip preview for Bramblequay Freight Ltd",
    meta: {
      Dimensions: "1,600 × 1,000 px", Size: "214 KB", Format: "PNG (simulated)",
      Captured: "Dec 14 · 14:08", Source: "Coralbay Sample Bank", Redaction: "Account masked •••• 9034",
    },
  },
  {
    id: "img-3",
    title: "Settlement summary · Cover page",
    src: cover,
    alt: "Settlement summary cover page preview",
    meta: {
      Dimensions: "1,240 × 1,754 px", Size: "186 KB", Format: "PNG preview",
      Captured: "Dec 14 · 13:55", Source: "Case HL-2026-14", Redaction: "Safe preview",
    },
  },
];
const shown = ref(0);
</script>

<template>
  <J3ImageViewer v-model="shown" :items="images" />
</template>
```

## Usage

Use keyboard shortcuts for actual size, fit to view, rotate, metadata, focus-trapped full screen and help.

### Do and don't

- Do: Use keyboard shortcuts for actual size, fit to view, rotate, metadata, focus-trapped full screen and help.
- Don't: Avoid hiding essential information behind a hover action.

### On phones

Swipe between images at fit. Double-tap or pinch to zoom into a detail.

### Anatomy

The toolbar controls scale and rotation. Thumbnails select an image and the info panel describes it.

## States

- Gallery · fit mode
- Loading
- Error

## Keyboard

Tab reaches the viewer, its toolbar buttons (Zoom out, Zoom in, 1:1, Fit, Rotate, Info when the image has details, ? named Keyboard shortcuts, Full screen), the stage, the Previous and Next image buttons that have somewhere to go, and each thumbnail. With focus anywhere in the viewer, ArrowLeft and ArrowRight move between images, + (or =) and - zoom by 50 %, 0 returns to fit, 1 switches between fit and the image's own size, R rotates by 90 degrees, I shows or hides the details, F turns full screen on or off, and ? opens or closes the shortcuts sheet, a J3ShortcutsDialog that closes with Escape too and returns focus; while it is open the other keys do nothing. Keys pressed with Control, Command or Alt are left to the browser. In full screen Tab stays inside, Escape leaves, and focus returns to where it was. Pressing Previous or Next at the last possible step moves focus to the stage, because that button turns off.

## Accessibility

A J3Card named by the image's title (else "Image viewer") with a toolbar (its icon-only buttons are J3IconButtons), a stage (role group, "Image canvas"), an optional Image details panel and, for two or more images, a thumbnail strip in J3ScrollArea. The count and the zoom value are polite live regions; 1:1, Fit, Info and Full screen carry aria-pressed, and so does each thumbnail ("Show" plus its title). Zoom keeps the point under the pointer in place, from 25 % to 800 % of fit, by wheel (at fit, only scrolling up zooms, so the page keeps scrolling down), pinch, double-click or double-tap, and the buttons; double-click switches between fit and the image's own size, or 200 % when they are the same. A zoomed image follows the pointer 1:1, glides only from the last 80 ms of movement and stops at its edges; at fit a sideways swipe over 48 px moves to the next image. A new image always opens at fit and fades in over 140 ms; the images before and after it load ahead. Above fit, a decorative 96 x 64 px minimap (aria-hidden) frames the visible part. With a mouse the Previous and Next buttons appear while the pointer or focus is on the stage; on touch they always show. Reduced motion removes the fade and the glide. Two fills are translucent mixes: a hovered or keyboard-focused Previous or Next button is color.v5.hover at 85 %, and the minimap frame is color.v5.accent at 22 %. An image that fails to load, or whose address is refused (javascript:, data: other than a PNG, JPEG, WebP, GIF, AVIF or SVG image, //host), shows "Preview unavailable". Loading shows a two-line J3Skeleton, error a J3ErrorState whose Retry emits retry, and no images a J3EmptyState, each in the middle of the frame. Forced colours draw focus rings, pressed frames and the minimap frame in Highlight. The ? button opens a J3ShortcutsDialog that lists the keys. Selection follows the provider and defaults to on for content.

## Focus ring

- The viewer itself (its ring moves 1 px inside in full screen): 1 px solid v5 focus red, 2 px outside its edge.
- The Zoom out button: J3Button's ring.
- The Zoom in button: J3Button's ring.
- The 1:1 button: J3Button's ring.
- The Fit button: J3Button's ring.
- The Rotate button: J3Button's ring.
- The Info button (when the image has details): J3Button's ring.
- The ? button, which opens the shortcuts sheet: J3Button's ring.
- The Full screen or Exit button: J3Button's ring.
- The stage that pans and zooms the image: 1 px solid v5 focus red, 2 px outside its edge.
- The Previous image button (when there is one): J3Button's ring.
- The Next image button (when there is one): J3Button's ring.
- The thumbnail strip's scroll area viewport, when it scrolls (tabindex 0): J3ScrollArea's ring.
- The first thumbnail: J3Button's ring.
- A thumbnail between the first and the last: J3Button's ring.
- The last thumbnail: J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | `readonly J3ImageViewerItem[]` | No | — | Images with a local source, title and alternative text. |
| `modelValue` | `number` | No | `0` | Zero-based index of the displayed image. |
| `loading` | `boolean` | No | `false` | Show a loading state until content is available. |
| `error` | `string` | No | — | Display the supplied error message. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `index: number` | Write the new value to modelValue. |
| `retry` | — | Emits the request to retry the operation. |

## Tokens

- `--color-v5-accent`
- `--color-v5-canvas`
- `--color-v5-data-rule`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-raised`
- `--color-v5-rose`
- `--color-v5-select`
- `--color-v5-subtle`
- `--color-v5-text`
- `--font-weight-bold`
- `--v5-motion-motion-fast`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-6`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-ui`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
