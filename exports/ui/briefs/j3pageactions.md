# @j3w1/ui 5.0.0-alpha.0 — J3PageActions brief

Theme 5.0.0-alpha.0 · Docs kit > Page content

Import `J3PageActions` from `@j3w1/ui/docs`.

Tab reaches Copy page as Markdown, View as Markdown (or View page), and when present Edit on GitHub and Open in Playground in source order. Inside a narrow page-actions container (540 px or narrower), Edit on GitHub and Open in Playground move into the More page actions J3Menu button, which opens with Enter, Space, ArrowDown or ArrowUp and closes with Escape. Buttons draw J3Button's 1 px solid v5 focus ring 2 px outside their edge and links draw a 1 px solid v5 focus ring 2 px outside their edge, on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app JavaScript bundles never pay for docs-kit components. Composes J3CopyButton (24 px framed chip with show-label), a secondary J3Button toggle carrying aria-pressed for Markdown view (emitting toggle with the next boolean state and syncing with the markdown prop), an optional Edit on GitHub anchor and an optional Open in Playground anchor both validated against raw C0/C1 control characters, network paths and the shared safe URL allowlist (omitted when refused; external http(s) destinations open in a new tab with rel="noopener noreferrer" and visually hidden " (opens in a new tab)" text in both wide and narrow layouts, with the external arrow glyph shown on wide links), and a 24 x 24 px More page actions J3Menu revealed under @container page-actions (max-width: 540px). On coarse pointers (pointer: coarse), labels shorten to "Copy Markdown", "Read Markdown" and "Playground" while keeping Copy and Read visible. Reduced motion suppresses chip colour and border transitions. Selection follows the provider and defaults to off for chrome.

[Example and API](../components/j3pageactions.md) · [JSON contract](../contracts/j3pageactions.json) · [Documentation](https://j3w1.github.io/theme/components/j3pageactions/)
