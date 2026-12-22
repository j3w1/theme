# @j3w1/ui 5.0.0-alpha.0 — J3Pager brief

Theme 5.0.0-alpha.0 · Docs kit > Navigation

Import `J3Pager` from `@j3w1/ui/docs`.

Tab moves across the Previous and Next destination links in source order. Enter follows the link. Each link draws a 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Renders a named <nav aria-label="Previous and next page"> in a two-column 12 px grid (collapsing to one column at 600 px and narrower) with Previous aligned to the start and Next aligned to the end. Each card has a 1 px v5 line frame, no fill, 8 12 px padding, a subtle caption direction label, and a v5 text destination title. Hover and press turn the frame v5 active red and the title v5 heading; keyboard focus turns only the title v5 heading and adds the focus ring. A missing end leaves an empty grid spacer at every width. id links to a "#" anchor; href takes any destination the kit's link rule allows (http, https, mailto, anchors, queries and relative paths), and a refused one renders the card as plain text without a link. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3pager.md) · [JSON contract](../contracts/j3pager.json) · [Documentation](https://j3w1.github.io/theme/components/j3pager/)
