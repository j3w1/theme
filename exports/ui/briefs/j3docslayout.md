# @j3w1/ui 5.0.0-alpha.0 — J3DocsLayout brief

Theme 5.0.0-alpha.0 · Docs kit > Navigation

Import `J3DocsLayout` from `@j3w1/ui/docs`.

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Arranges three regions in a CSS grid (1fr / 2.5fr / 1fr with 16 px gap, collapsing to one column with 8 px gap at 620 px and narrower): an <aside> navigation rail (falling back to "Contents"), the default article slot (falling back to a J3Prose "Guide content" block), and the outline slot (falling back to "On this page"). Setting wide only adds the j3-docs-layout--wide class for the page's own wide-example styles; the layout itself does not change. Selection follows the provider, defaults to on for content, and scopes overrides to descendants.

[Example and API](../components/j3docslayout.md) · [JSON contract](../contracts/j3docslayout.json) · [Documentation](https://j3w1.github.io/theme/components/j3docslayout/)
