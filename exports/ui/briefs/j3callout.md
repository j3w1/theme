# @j3w1/ui 5.0.0-alpha.0 — J3Callout brief

Theme 5.0.0-alpha.0 · Docs kit > Page content

Import `J3Callout` from `@j3w1/ui/docs`.

The layout adds no tab stop. Its children keep their own keyboard behavior and source order.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Renders a J3Prose callout block (8 12 px padding, 4 px grid gap) tinted at 8 % tone over v5 canvas with a 30 % tone border, v5 rose body copy, and a bold inline-flex title pairing a 14 px J3Icon glyph with the tone label or custom title (note: sky/note, tip: green/idea, warning: gold/warning, danger and error: danger/close). Unknown kinds fall back safely to note; the default slot replaces the plain text prop. Selection follows the provider, defaults to on for content, and scopes overrides to descendants.

[Example and API](../components/j3callout.md) · [JSON contract](../contracts/j3callout.json) · [Documentation](https://j3w1.github.io/theme/components/j3callout/)
