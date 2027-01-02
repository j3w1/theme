# @j3w1/ui 5.8.1 — J3Icon brief

Theme 5.8.1 · Text and content > Icons and marks

Import `J3Icon` from `@j3w1/ui`.

The decorative icon adds no tab stop. Put the accessible name on the control.

Pair symbols with visible text. Decorative icons are hidden from assistive technology; the six pull-request state icons (pr-draft, pr-running, pr-failed, pr-ready, pr-merged, pr-closed) live in the full icon set (app.use(UI)), expose role img with a descriptive screen-reader label and carry default status colours (muted, gold, danger, status-ok, status-merged, danger) that callers can override with color; pr-running, pr-failed and pr-ready share the open pull-request glyph, so pair them with visible text or J3Status where colour cannot be the sole cue. Size follows density unless specified in pixels. Other icons draw in currentColor: the element that holds it supplies the colour role, and brand adds only the j3-icon-brand class. The 16-unit icons (inbox, globe, more) keep their own 1.35 stroke, and the role marks (rm-) and status glyphs (sg-) are filled; this full set needs app.use(UI). A name with nothing to draw stays empty and warns once in development. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3icon.md) · [JSON contract](../contracts/j3icon.json) · [Documentation](https://j3w1.github.io/theme/components/j3icon/)
