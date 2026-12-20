# @j3w1/ui 5.0.0-alpha.0 — J3WaitState brief

Theme 5.0.0-alpha.0 · Feedback > States

Import `J3WaitState` from `@j3w1/ui`.

Adds no tab stop when rendered without actions or details. Optional details toggle, Retry and Dismiss buttons are reachable by Tab and activated with Enter or Space; the private inline details toggle updates aria-expanded and aria-controls and draws a 1 px solid v5 focus ring 1 px inside its edge on keyboard focus only (Highlight under forced colours).

Exposed with role status (or alert when state resolves to a danger tone). Framed on the v5 canvas with a 1 px v5 line border, 8 / 12 px padding, 56 px minimum height and 11.5 px / 1.5 UI typography, with the wrapping status chip (default state queued, labelled by title) and message or default slot centred vertically and horizontally within a 32ch measure (decision 287). Optional technical details currently render through a private internal inline toggle (not exported) that matches v1.38's disclosure layout (11.5 px / 1.6 mono inline code inside the indented disclosure body) and will be swapped for J3Disclosure when the C2-10 slice lands. Optional Retry and Dismiss buttons use J3Button. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3waitstate.md) · [JSON contract](../contracts/j3waitstate.json) · [Documentation](https://j3w1.github.io/theme/components/j3waitstate/)
