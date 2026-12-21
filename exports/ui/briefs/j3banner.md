# @j3w1/ui 5.0.0-alpha.0 — J3Banner brief

Theme 5.0.0-alpha.0 · Feedback > Messages

Import `J3Banner` from `@j3w1/ui`.

Adds no tab stop when rendered without actions, retry, closable or details. Optional details toggle, Retry, actions-slot controls and Dismiss buttons follow source order in Tab and activate with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

Exposes role status by default and role alert when state resolves to a danger tone (error, failed, fail, down, busy or danger). Renders a workspace-wide status banner with an 8 % tinted fill, 1 px 30 % frame, bold hue-tinted title and decorative 14 px leading J3Icon (aria-hidden; note, check, warning or close) from its own hue over v5 canvas (v5 sky, v5 green, v5 gold or v5 danger), with v5 rose supporting copy stacked beneath the title (or inline when inline is true) at 11.5 px / 1.5 UI typography and 6 / 9 px padding (4 / 8 px when inline). Dismissal is controlled by the caller through closable and the close event. Optional technical details render through a private internal inline toggle (not exported) until J3Disclosure ships. Selection follows the provider, defaults to on for content, and forwards to composed icon and button children.

[Example and API](../components/j3banner.md) · [JSON contract](../contracts/j3banner.json) · [Documentation](https://j3w1.github.io/theme/components/j3banner/)
