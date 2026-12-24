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

### On phones

The preview scales to the column while print dimensions remain unchanged.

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

| Prop | Type | Required | Default |
| --- | --- | --- | --- |
| `kind` | `"barcode" \| "mark"` | No | `"barcode"` |
| `code` | `string` | No | `"NP00012345"` |
| `pattern` | `string \| RegExp` | No | — |
| `name` | `string` | No | — |
| `category` | `string` | No | — |
| `website` | `string` | No | `"northpier.example"` |
| `destination` | `string` | No | `"LIM, PE"` |
| `symbology` | `"CODE128"` | No | `"CODE128"` |
| `widthMm` | `number` | No | — |
| `heightMm` | `number` | No | — |
| `textScale` | `number` | No | `1` |
| `language` | `"zh" \| "es" \| "en"` | No | `"zh"` |
| `dpi` | `number` | No | `300` |
| `logo` | `string \| Blob \| ImageBitmap` | No | — |
| `label` | `string` | No | — |
| `displayWidth` | `number` | No | — |
| `selectable` | `boolean \| "all"` | No | — |
| `src` | `string` | No | — |

| Event | Payload |
| --- | --- |
| `error` | `message: string` |
| `render` | `result: J3BarcodeRenderResult` |

| Method | Parameters | Returns |
| --- | --- | --- |
| `render` | — | `Promise<void>` |
| `toBlob` | — | `Promise<Blob \| null>` |
| `toSVG` | — | `string` |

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

- [J3RemoteFrame](https://j3w1.github.io/theme/components/j3remoteframe/)
