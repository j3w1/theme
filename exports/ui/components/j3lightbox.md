# @j3w1/ui 5.0.0-alpha.0 — J3Lightbox

Theme 5.0.0-alpha.0 · Documents and media > Viewers

[Documentation](https://j3w1.github.io/theme/components/j3lightbox/)

Inspect an image at a larger size without losing the current page.

## Example

```vue
<script setup lang="ts">
import { computed, ref } from "vue";
import { J3Button, J3Lightbox } from "@j3w1/ui";

const drawing = (path: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="270"><path d="${path}" fill="none" stroke="white" stroke-width="2"/></svg>`)}`;

const images = [
  { alt: "Parcel outline", src: drawing("M80 92 180 48 280 92 180 136ZM80 92V188L180 232V136M280 92V188L180 232") },
  { alt: "Whiteboard review plan", src: drawing("M40 30H320V220H40ZM64 60H152V104H64ZM208 60H296V104H208Z") },
  { alt: "Packing list", src: drawing("M110 30H250V240H110ZM130 70H230M130 110H230M130 150H190") },
];
const open = ref(false);
const at = ref(1);
const neighbours = computed(() => [images[at.value - 1]?.src, images[at.value + 1]?.src].filter((src) => src !== undefined));
</script>

<template>
  <J3Button @click="open = true">Open preview</J3Button>
  <J3Lightbox
    v-model:open="open"
    title="Picture viewer"
    :src="images[at]?.src"
    :alt="images[at]?.alt"
    :index="at"
    :total="images.length"
    :preload="neighbours"
    @previous="at -= 1"
    @next="at += 1"
  />
</template>
```

## Usage

Give the image alternative text. Escape closes the preview and restores the trigger.

### Do and don't

- Do: Launch J3Lightbox from J3Thumbnail and always provide meaningful alt descriptions.
- Don't: Don’t auto-advance images like a marketing carousel.

### On phones

Double-tap to toggle zoom. On-screen controls move between previews.

### Anatomy

1. **Viewer** displays the selected media.
2. **Controls** move through the collection and close the viewer.

## States

- Fit view (100%)
- Zoomed (200%)

## Keyboard

Opening moves focus to the image view; Tab then moves through the Previous and Next image buttons that have somewhere to go and the Close button, and stays inside the dialog. In the view, ArrowLeft emits previous and ArrowRight emits next while there is such an image, + (or =) and - zoom by 50 % but not below fit, 0 returns to fit and 1 switches between fit and the image's own size; keys pressed with Control, Command or Alt are left to the browser. Escape closes unless persistent is set, and focus returns to the control that opened the lightbox. A press that turns its own button off moves focus to the view.

## Accessibility

A J3Dialog named by title (default "Image preview"), modal, with 10 px between its frame and its content. The image is at most 65 % of the viewport height and sits between two 24 px round J3IconButtons, shown when total is above 0. The caption in the footer is a polite live region with the image's name (alt, else title, else "Image"), its position and its zoom ("Fit" or a percentage of fit), next to a hint that names the keys for a mouse and the gestures for a touch screen. Double-click, double-tap, wheel and pinch zoom around the pointer inside the image's own frame, a zoomed image pans 1:1, and at fit a sideways swipe over 48 px emits previous or next. zoomed shows 200 % of fit. Opening starts from the zoomed prop and a new image starts at fit, fading in over 140 ms unless motion is reduced. Addresses in preload are loaded ahead while the lightbox is open. An image that fails to load, or whose address is refused (javascript:, data: other than a PNG, JPEG, WebP, GIF, AVIF or SVG image, //host), shows "Preview unavailable". The default slot replaces the image and has no zoom; its own controls keep their keys. Forced colours draw the view's focus ring in Highlight. Selection follows the provider and defaults to on for content.

## Focus ring

- The close button (when open): J3Button's ring.
- The body scroll area viewport, when the content scrolls (tabindex 0): J3ScrollArea's ring.
- The view that holds the image and takes focus on opening: 1 px solid v5 focus red, 2 px outside its edge.
- The Previous image button (when there is one): J3Button's ring.
- The Next image button (when there is one): J3Button's ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `boolean` | No | `false` | Parent value for open. |
| `title` | `string` | No | — | Heading for the content. |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `index` | `number` | No | `0` | Zero-based position in the collection. |
| `total` | `number` | No | `0` | Total number of items or units. |
| `zoomed` | `boolean` | No | `false` | Show the image at 200 % of its fitted size. |
| `preload` | `readonly string[]` | No | — | Addresses of neighbouring images to load while the lightbox is open. |
| `width` | `"sm" \| "md" \| "lg"` | No | `"sm"` | Width or size preset. |
| `persistent` | `boolean` | No | `false` | Keep the lightbox open on Escape and on backdrop presses. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Slot | Props | Description |
| --- | --- | --- |
| `default` | — | Main content supplied by the caller. |

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `open: boolean` | Write the new value to open. |
| `update:zoomed` | `zoomed: boolean` | Emits true when the image is zoomed in and false when it returns to fit. |
| `previous` | — | Fires when the user requests previous. |
| `next` | — | Fires when the user requests next. |

## Tokens

- `--color-v5-canvas`
- `--color-v5-focus`
- `--color-v5-heading`
- `--color-v5-hover`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-rose`
- `--color-v5-subtle`
- `--font-weight-bold`
- `--v5-motion-motion-regular`
- `--v5-size-hair`
- `--v5-size-space-10`
- `--v5-size-space-12`
- `--v5-size-space-24`
- `--v5-size-space-8`
- `--v5-type-font-caption`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
