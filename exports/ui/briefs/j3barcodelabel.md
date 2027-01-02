# @j3w1/ui 5.8.1 — J3BarcodeLabel brief

Theme 5.8.1 · Documents and media > Media

Import `J3BarcodeLabel` from `@j3w1/ui`.

The barcode label adds no tab stop. Put print, download or export controls in the surrounding view.

Renders a figure holding a print-resolution canvas with role img and an accessible name from label (else "Barcode label <code>" or "Carton mark <code>"). The white printed artefact uses color.v5.print-surface inside a 1 px v5 line outline at a 3 px offset, and prints at exact widthMm by heightMm while hiding the on-screen 11 px v5 rose metadata caption. Encodes real CODE128 bars with a zero-dependency auto-mode encoder (JsBarcode 3.12.3 MIT); label canvas typography keeps Arial and Microsoft YaHei per the carton-label font exception. Generic ASCII CODE128 validation accepts an optional pattern RegExp or anchored pattern string; invalid input or a dpi outside 1 to 1,200 draws nothing, emits error with the message, and announces it in a 12 px v5 danger figcaption with role alert. Exposed methods toBlob() (writes a PNG pHYs chunk, e.g. 300 dpi = 11,811 px/m, and returns null when no label is drawn) and toSVG() (self-contained SVG with mm dimensions, bars, text and cropped logo data URL) reject or throw J3BarcodeError (code invalid-dpi) on out-of-range dpi. logo accepts only local data (a data:image/... URL, an image Blob or File, or an ImageBitmap) and never fetches remote URLs. When src is set, renders an img.j3-print-label with alt from label (else "Barcode"). The printed label places the website top-left, destination top-right, CODE128 bars at 17.5%–46.5% height, the black code band and the uppercase Spanish name; the carton mark places the first two code characters, the code band, three caption lines and the Chinese category. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3barcodelabel.md) · [JSON contract](../contracts/j3barcodelabel.json) · [Documentation](https://j3w1.github.io/theme/components/j3barcodelabel/)
