# @j3w1/ui 5.8.1 — J3NodeChip brief

Theme 5.8.1 · Charts > Flows and pipelines

Import `J3NodeChip` from `@j3w1/ui`.

The node chip is a native button (one tab stop standalone, or roving tabindex 0 inside J3Graph). Enter and Space select the node and emit select. Standalone chips draw a 1 px solid v5 focus ring 2 px outside their edge on keyboard focus only (1 px inside inside J3Graph), never after a mouse press.

Renders a native button with aria-pressed reflecting selected and a quiet 1 px v5 line border (v5 surface in default density, v5 raised in compact density; v5 accent border and hover/message-own fill with bold heading text when selected) pairing a leading decorative role J3Icon in the node's identity colour, bold heading title, top-right J3Status chip so state never relies on colour alone, one line of current activity/metadata, timestamp, and optional real context/token counts shown only when provided. In compact density, lines truncate with ellipsis inside J3Graph and wrap cleanly standalone, while J3Tooltip opens on hover and keyboard focus showing truncated lines and full line text stays in the button's accessible name. Identity colours accept approved v5 role keys, strict single var(--color-v5-...) / var(--j3-...) references, or strictly validated app identity literals parsed purely in JavaScript, lightening weak colours to 3:1 on black for the role icon while keeping the resting card border quiet. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3nodechip.md) · [JSON contract](../contracts/j3nodechip.json) · [Documentation](https://j3w1.github.io/theme/components/j3nodechip/)
