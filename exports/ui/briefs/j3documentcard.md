# @j3w1/ui 5.0.0-alpha.0 — J3DocumentCard brief

Theme 5.0.0-alpha.0 · Documents and media > Files

Import `J3DocumentCard` from `@j3w1/ui`.

The card is a tab stop (tabindex 0): Enter emits open and Space emits select. Tab then moves to the corner selection J3Checkbox and, when redacted is true, the press-and-hold reveal J3Button (holding Space or Enter reveals the thumbnail only while held; releasing restores redaction).

Builds on J3Card to present one financial or trade document in vertical grid or side-by-side list layout. Thumbnails sit on color.v5.raised above a 1 px color.v5.data-rule (D-073) divider and default to redacted (7 px blur at 42 % brightness); reveal is strictly press-and-hold via pointer capture or key hold and clears on release, blur or pointer cancel so previews never remain unredacted. Unsafe thumbnail URL schemes (such as javascript:, vbscript:, data:text/html, or protocol-relative paths) fall back to a 24 px type icon. Shows a corner J3Checkbox with a visually hidden accessible name, a J3Badge type tag, a bold title and metadata line with J3Match highlighting when query is set, a row-sized J3Money amount with currency code (dimmed neutral when supersededBy is set), and a J3Status footer switching to a warning Superseded revision block when supersededBy is provided. Selected cards fill color.v5.select and hold the visually hidden word "Selected"; loading renders a three-line J3Skeleton. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3documentcard.md) · [JSON contract](../contracts/j3documentcard.json) · [Documentation](https://j3w1.github.io/theme/components/j3documentcard/)
