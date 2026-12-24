# @j3w1/ui 5.0.0-alpha.0 — J3BarcodeLabel

Theme 5.0.0-alpha.0 · Documents and media > Media

[Documentation](https://j3w1.github.io/theme/components/j3barcodelabel/)

Print a product barcode or carton mark with the carton label layout.

## Example

```vue
<script setup lang="ts">
import { J3BarcodeLabel, J3Cluster } from "@j3w1/ui";
</script>

<template>
  <J3Cluster :gap="16" align="start">
    <J3BarcodeLabel
      kind="barcode"
      code="NP00012345A"
      name="Taza de cerámica roja 350 ml"
      category="陶瓷杯"
      language="zh"
    />
    <J3BarcodeLabel
      kind="mark"
      code="NP00012345"
      name="Taza de cerámica roja 350 ml"
      category="陶瓷杯"
      language="es"
    />
  </J3Cluster>
</template>
```

## Usage

Use any CODE128 text that fits the label. Pass pattern to restrict the code format. The printer uses the fixed exporter geometry and label fonts.

### Do and don't

- Do: Use the exporter’s print dimensions.
- Don't: Avoid scaling a rendered label.

### On phones

The preview scales to the column while print dimensions remain unchanged.

### Anatomy

1. A canvas at print resolution holds the whole white label: website top-left, destination top-right, CODE128 bars at 17.5%–46.5% height, the black code band and the uppercase Spanish name; the carton mark has the first two code characters, the code band, three caption lines and the Chinese category.

## States

- Product barcode · Chinese category
- Product barcode · Spanish
- Carton mark (base code)
- Pattern mismatch · restricted to digits

## Keyboard

The barcode label adds no tab stop. Put print, download or export controls in the surrounding view.

## Accessibility

Renders a figure holding a print-resolution canvas with role img and an accessible name from label (else "Barcode label <code>" or "Carton mark <code>"). The white printed artefact uses D-064 color.v5.print-surface inside a 1 px v5 line outline at a 3 px offset, and prints at exact widthMm by heightMm while hiding the on-screen 11 px v5 rose metadata caption. Encodes real CODE128 bars with a zero-dependency auto-mode encoder (JsBarcode 3.12.3 MIT); label canvas typography keeps Arial and Microsoft YaHei per the carton-label font exception. Generic ASCII CODE128 validation accepts an optional pattern RegExp or anchored pattern string; invalid input or a dpi outside 1 to 1,200 draws nothing, emits error with the message, and announces it in a 12 px v5 danger figcaption with role alert. Exposed methods toBlob() (writes a PNG pHYs chunk, e.g. 300 dpi = 11,811 px/m, and returns null when no label is drawn) and toSVG() (self-contained SVG with mm dimensions, bars, text and cropped logo data URL) reject or throw J3BarcodeError (code invalid-dpi) on out-of-range dpi. logo accepts only local data (a data:image/... URL, an image Blob or File, or an ImageBitmap) and never fetches remote URLs. When src is set, renders an img.j3-print-label with alt from label (else "Barcode"). Selection follows the provider and defaults to on for content.

## Focus ring

It adds no focusable element of its own, so it draws no focus ring.

## API

Import from `@j3w1/ui`.

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `"barcode" \| "mark"` | No | `"barcode"` | barcode (product label, 40 × 20 mm) or mark (carton mark, 148.5 × 105 mm). Sets the default size and layout. |
| `code` | `string` | No | `"NP00012345"` | Nonempty CODE128 text. Case, punctuation and spaces are preserved. |
| `pattern` | `string \| RegExp` | No | — | Optional application rule. Pass a full-match pattern string or a regular expression. |
| `name` | `string` | No | — | Spanish product name on the barcode label; printed in capitals and wrapped to two lines. |
| `category` | `string` | No | — | Chinese category on the carton mark. |
| `website` | `string` | No | `"northpier.example"` | Top-left line of the barcode label. |
| `destination` | `string` | No | `"LIM, PE"` | Top-right line of the barcode label. |
| `symbology` | `"CODE128"` | No | `"CODE128"` | CODE128 only (carton label layout encoder). |
| `widthMm` | `number` | No | — | Physical width; defaults to the kind’s preset. |
| `heightMm` | `number` | No | — | Physical height; defaults to the kind’s preset. |
| `textScale` | `number` | No | `1` | Multiplies every text size, as the exporter’s setting does. |
| `language` | `"zh" \| "es" \| "en"` | No | `"zh"` | Caption language on the carton mark: zh, es or en. |
| `dpi` | `number` | No | `300` | Print resolution of the canvas and SVG pixel grid. |
| `logo` | `string \| Blob \| ImageBitmap` | No | — | Logo as a data: URL (data:image/…), a Blob or File of an image type, or an ImageBitmap. Never a URL: the label never fetches, so any other value shows an error. Cropped to its artwork bounds for the carton label layout; toSVG() embeds it, so the SVG is self-contained. |
| `label` | `string` | No | — | Accessible name of the label image. |
| `displayWidth` | `number` | No | — | On-screen width in CSS px; print size is unaffected. |
| `selectable` | `boolean \| "all"` | No | — | Inherit selection or choose true, false or all. |
| `src` | `string` | No | — | Earlier 5.0 API: show a supplied print image instead of drawing. |

| Event | Payload | Description |
| --- | --- | --- |
| `error` | `message: string` | Emitted with the exporter’s message when the label cannot be drawn. |
| `render` | `result: J3BarcodeRenderResult` | Emitted after each draw with { width, height, geometry, model }. |

| Method | Parameters | Returns | Description |
| --- | --- | --- | --- |
| `render` | — | `Promise<void>` | Redraw now, e.g. after a font loads. |
| `toBlob` | — | `Promise<Blob \| null>` | Resolve a PNG blob at print resolution. |
| `toSVG` | — | `string` | Return the print-ready SVG string for this label (physical size in mm). |

### Print and export

| Name | Contract |
| --- | --- |
| owns | Drawing only. The component never fetches, stores, counts prints or exports files. The parent owns the data, code history, print count and export. A src image is an ordinary image that the browser loads. |
| print size | barcode: 40 × 20 mm. mark: 148.5 × 105 mm, A6 landscape. widthMm and heightMm override both. |
| resolution | dpi, 300 by default. The canvas is widthMm × dpi / 25.4 px wide: 472 × 236 px for barcode and 1,754 × 1,240 px for mark. |
| SVG output | toSVG() returns one SVG string per label, with its size in mm and its viewBox in print pixels. It draws the same bars, text and logo as the canvas. The logo is embedded, so the file needs nothing else. |
| PNG output | toBlob() resolves a PNG at print resolution with its dpi written in the file, so print dialogs size the label correctly. It resolves null when no label is drawn, and rejects a dpi outside 1 to 1,200. |
| @media print | The canvas prints at exactly widthMm × heightMm, without its caption. |
| errors | Invalid input shows its message and emits it with @error. Nothing is drawn. |
| symbology | CODE128 only. Any other value shows an error. |

## Tokens

- `--color-v5-danger`
- `--color-v5-line`
- `--color-v5-print-surface`
- `--color-v5-rose`
- `--print-h`
- `--print-w`
- `--v5-size-hair`
- `--v5-size-space-12`
- `--v5-size-space-4`
- `--v5-size-space-8`
- `--v5-type-font-caption`
- `--v5-type-font-panel`
- `--v5-type-leading-reading`
- `--v5-type-mono`

## Related

- [J3FileBrowser](https://j3w1.github.io/theme/components/j3filebrowser/)
- [J3DocumentGallery](https://j3w1.github.io/theme/components/j3documentgallery/)
- [J3DocumentCard](https://j3w1.github.io/theme/components/j3documentcard/)
- [J3Thumbnail](https://j3w1.github.io/theme/components/j3thumbnail/)
- [J3DocumentViewer](https://j3w1.github.io/theme/components/j3documentviewer/)
- [J3ImageViewer](https://j3w1.github.io/theme/components/j3imageviewer/)
- [J3Lightbox](https://j3w1.github.io/theme/components/j3lightbox/)
- [J3SheetViewer](https://j3w1.github.io/theme/components/j3sheetviewer/)
