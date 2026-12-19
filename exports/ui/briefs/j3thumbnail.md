# @j3w1/ui 5.0.0-alpha.0 — J3Thumbnail brief

Theme 4.0.0 · Documents and media > Files

Import `J3Thumbnail` from `@j3w1/ui`.

With an image the thumbnail is one button: Tab to it and press Enter or Space to open the image (the zoom event). A disabled thumbnail is skipped. The fallback box adds no tab stop.

The button is named "Zoom " and the alt text, else "Zoom image"; the image inside it has the alt text. It is 72 px wide at 4:3 with a 1 px v5 edge border, the image filling the box: fit cover (default) crops it, contain shows it whole. Hover turns the border v5 active red; keyboard focus shows the one 1 px solid v5 focus ring 2 px outside the edge, never after a mouse press; leave at least 3 px between thumbnails and from a clipping edge so the ring is never cut off. Disabled fades to v5.state.disabled-opacity with the v5 disabled border and the not-allowed cursor, and never emits zoom. When the image fails to load, also before a server-rendered page hydrates, the thumbnail emits error and shows "Preview unavailable" until the src changes; state failed shows the same. The check after hydration covers only an image whose src is unchanged since the check began and still current one tick after it failed to decode; a src changed or a thumbnail removed by then reports nothing for the old src, and a new src goes through the normal load and error events. The fallback replaces the button, so if it had focus, focus returns to the page. Without a src it shows the empty text, else "Name needed". state loading shows the busy box with aria-busy and the text "Loading preview" until J3Skeleton is promoted. Fallback boxes are 100 px wide at 4:3 with 11 px muted centred text. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3thumbnail.md) · [JSON contract](../contracts/j3thumbnail.json) · [Documentation](https://j3w1.github.io/theme/components/j3thumbnail/)
