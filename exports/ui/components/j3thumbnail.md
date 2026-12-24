# @j3w1/ui 5.0.0-alpha.0 — J3Thumbnail

Theme 5.0.0-alpha.0 · Documents and media > Files

[Documentation](https://j3w1.github.io/theme/components/j3thumbnail/)

Give an attachment a compact preview and an explicit fallback.

## Example

```vue
<script setup lang="ts">
import { ref } from "vue";
import { J3Cluster, J3Lightbox, J3Thumbnail } from "@j3w1/ui";
import parcel from "./assets/parcel.svg";

const open = ref(false);
</script>

<template>
  <J3Cluster>
    <figure>
      <J3Thumbnail class="picture" :src="parcel" alt="Parcel" @zoom="open = true" />
      <figcaption>Parcel</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" state="loading" />
      <figcaption>Loading</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" state="failed" />
      <figcaption>Unavailable</figcaption>
    </figure>
    <figure>
      <J3Thumbnail class="picture" />
      <figcaption>Missing</figcaption>
    </figure>
    <J3Lightbox v-model:open="open" :src="parcel" title="Parcel" />
  </J3Cluster>
</template>

<style scoped>
figure {
  position: relative;
  width: 84px;
  margin: 0;
}

.picture {
  width: 84px;
  height: 84px;
}

figcaption {
  padding: 4px;
  font-size: 11px;
  line-height: 16px;
  text-align: center;
  white-space: nowrap;
}

@media (max-width: 800px) {
  figcaption {
    overflow-wrap: anywhere;
    white-space: normal;
  }
}

figure:first-child figcaption {
  margin-top: 4px;
}
</style>
```

## Usage

The zoom event carries the image source. Name the image and keep missing, loading and failed states distinct.

### Do and don't

- Do: Show a shimmer skeleton while loading and open full view in J3Lightbox.
- Don't: Don’t put a full lightbox caption bar inside a small thumbnail.

### On phones

Tap the preview to open the larger image. The thumbnail keeps its aspect ratio.

### Anatomy

1. **Image** fits the preview area.
2. **Alternative text** describes the image when it cannot load.

## States

- Default
- Hover (border #e53935)
- Focus

## Keyboard

With an image the thumbnail is one button: Tab to it and press Enter or Space to open the image (the zoom event). A disabled thumbnail is skipped. The fallback box adds no tab stop.

## Accessibility

The button is named "Zoom " and the alt text, else "Zoom image"; the image inside it has the alt text. It is 160 px wide, never wider than its container (max-width 100 %), at 4:3 (120 px tall at full width), on the v5 canvas with a 1 px v5 line border and square corners, the image filling the box: fit cover (default) crops it, contain shows it whole. Hover turns the border v5 active red; keyboard focus shows the one 1 px solid v5 focus ring 2 px outside the edge, never after a mouse press; leave at least 3 px between thumbnails and from a clipping edge so the ring is never cut off. Disabled fades to v5.state.disabled-opacity with the v5 disabled border and the not-allowed cursor, and never emits zoom. When the image fails to load the thumbnail emits error and shows "Preview unavailable" until the src changes; state failed shows the same. Known limit, as in v1.38: a server-rendered image that fails before the page hydrates has already fired its error event, so it stays a button showing the broken image and emits no error. The fallback replaces the button, so if it had focus, focus returns to the page. Without a src it shows the empty text, else "Name needed". state loading shows the busy box with aria-busy and the text "Loading preview" until J3Skeleton is promoted. Fallback boxes are 100 px wide at 4:3 with a 1 px v5 edge border, no fill and 11 px muted centred text. Selection follows the provider and defaults to off for chrome.

## Focus ring

- The zoom button: 1 px solid v5 focus red, 2 px outside its edge.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `src` | `string` | No | — | Local or application-supplied media source. |
| `alt` | `string` | No | — | Text alternative for the image. |
| `fit` | `"cover" \| "contain"` | No | `"cover"` | Use contain to keep a complete document visible, or cover for photos. |
| `state` | `"loading" \| "failed"` | No | — | Current interaction or workflow state. |
| `empty` | `string` | No | — | Text shown when there is no image source. |
| `disabled` | `boolean` | No | `false` | Keep the control visible and block interaction. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |

| Event | Payload | Description |
| --- | --- | --- |
| `zoom` | `src: string` | Emits the image or zoom request. |
| `error` | — | Fires when the image cannot be loaded. |

## Tokens

- `--color-v5-active`
- `--color-v5-canvas`
- `--color-v5-disabled-border`
- `--color-v5-edge`
- `--color-v5-focus`
- `--color-v5-line`
- `--color-v5-muted`
- `--color-v5-text`
- `--v5-motion-quick`
- `--v5-size-hair`
- `--v5-state-disabled-opacity`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-mono`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
- [J3TextViewer](https://j3w1.github.io/theme/components/j3textviewer/)
