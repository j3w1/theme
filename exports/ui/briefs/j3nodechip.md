# @j3w1/ui 5.0.0-alpha.0 — J3NodeChip brief

Theme 5.0.0-alpha.0 · Charts > Flows and pipelines

Import `J3NodeChip` from `@j3w1/ui`.

The node chip is a native button (one tab stop standalone, or roving tabindex 0 inside J3Graph). Enter and Space select the node and emit select. Standalone chips draw a 1 px solid v5 focus ring 2 px outside their edge on keyboard focus only (1 px inside inside J3Graph), never after a mouse press.

Renders a native button with aria-pressed reflecting selected and a 1 px v5 line frame (v5 surface in default density, v5 raised in compact density; v5 accent border and hover/message-own fill with bold heading text when selected) pairing a leading decorative J3Icon (default grid), an optional 8 px circular identity colour dot (aria-hidden), bold heading title, secondary rose metadata/counts, timestamp and a J3Status chip so state never relies on colour alone. In compact density, lines truncate with ellipsis inside J3Graph and wrap cleanly standalone, while J3Tooltip opens on hover and keyboard focus showing truncated lines and full line text stays in the button's accessible name. Identity colours accept approved v5 role keys, strict single var(--color-v5-...) / var(--j3-...) references, or strictly validated app identity literals parsed purely in JavaScript: colours >= 3:1 on black colour both the 1 px frame and 8 px dot, while weaker colours keep the v5 line frame and lighten the 8 px dot to 3:1 on black. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3nodechip.md) · [JSON contract](../contracts/j3nodechip.json) · [Documentation](https://j3w1.github.io/theme/components/j3nodechip/)
