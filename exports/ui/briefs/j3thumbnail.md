# @j3w1/ui 5.0.0-alpha.0 — J3Thumbnail brief

Theme 5.0.0-alpha.0 · Documents and media > Files

Import `J3Thumbnail` from `@j3w1/ui`.

With an image the thumbnail is one button: Tab to it and press Enter or Space to open the image (the zoom event). A disabled thumbnail is skipped. The fallback box adds no tab stop.

The button is named "Zoom " and the alt text, else "Zoom image"; the image inside it has the alt text. It is 160 px wide, never wider than its container (max-width 100 %), at 4:3 (120 px tall at full width), on the v5 canvas with a 1 px v5 line border and square corners, the image filling the box: fit cover (default) crops it, contain shows it whole. Hover turns the border v5 active red; keyboard focus shows the one 1 px solid v5 focus ring 2 px outside the edge, never after a mouse press; leave at least 3 px between thumbnails and from a clipping edge so the ring is never cut off. Disabled fades to v5.state.disabled-opacity with the v5 disabled border and the not-allowed cursor, and never emits zoom. When the image fails to load the thumbnail emits error and shows "Preview unavailable" until the src changes; state failed shows the same. Known limit, as in v1.38: a server-rendered image that fails before the page hydrates has already fired its error event, so it stays a button showing the broken image and emits no error. The fallback replaces the button, so if it had focus, focus returns to the page. Without a src it shows the empty text, else "Name needed". state loading shows the busy box with aria-busy and the text "Loading preview" until J3Skeleton is promoted. Fallback boxes are 100 px wide at 4:3 with a 1 px v5 edge border, no fill and 11 px muted centred text. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3thumbnail.md) · [JSON contract](../contracts/j3thumbnail.json) · [Documentation](https://j3w1.github.io/theme/components/j3thumbnail/)
