# @j3w1/ui 5.0.0-alpha.0 — J3Kbd brief

Theme 5.0.0-alpha.0 · Text and content > Text

Import `J3Kbd` from `@j3w1/ui`.

The key cap is not focusable and adds no tab stop. It only names a key; the shortcut itself belongs to the control or page.

Use one J3Kbd per key, never "Ctrl+K" as plain text; assistive technology reads the key's text. The quiet key is 20 px tall with 3 px corners, a black face, a 1 px line frame and its legend at 11 px in the mono face. pressed (or holding it down) lights the legend red with a glow on the text and a faint red glare of about 2 px around the key, and sinks it 1 px, changing with v5.motion-fast; under reduced motion only the colour changes. variant "lit" is the opt-in showcase key: a bold v5 ember legend at 12 px on the v5 cap face, in a v5 accent frame with a 2 px canvas edge below and a red glow. The key is chrome, so selection is off unless selectable turns it on.

[Example and API](../components/j3kbd.md) · [JSON contract](../contracts/j3kbd.json) · [Documentation](https://j3w1.github.io/theme/components/j3kbd/)
