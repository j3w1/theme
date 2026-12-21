# @j3w1/ui 5.0.0-alpha.0 — J3Alert brief

Theme 5.0.0-alpha.0 · Feedback > Messages

Import `J3Alert` from `@j3w1/ui`.

Adds no tab stop when rendered without actions, retry, closable or details. Optional details toggle, Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

Exposes role status by default and role alert when state resolves to a danger tone (error, failed, fail, down, busy or danger). Each notice derives its 8 % tinted fill, 1 px 30 % frame, bold title and decorative 14 px leading J3Icon (aria-hidden; note for info/quiet, check for ok/success, warning triangle for warning/warn, close cross for danger/error) from its own hue over v5 canvas (v5 sky, v5 green, v5 gold or v5 danger), with v5 rose supporting copy (or default slot) at 12 / 18 px and 6 / 9 px padding (4 / 8 px when inline). Optional technical details render through a private internal inline toggle (not exported) matching the disclosure layout until J3Disclosure ships. Optional Retry and Dismiss buttons use J3Button with Dismiss labelled "Dismiss". Selection follows the provider, defaults to on for content, and forwards to composed icon and button children.

[Example and API](../components/j3alert.md) · [JSON contract](../contracts/j3alert.json) · [Documentation](https://j3w1.github.io/theme/components/j3alert/)
