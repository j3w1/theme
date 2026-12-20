# @j3w1/ui 5.0.0-alpha.0 — J3EmptyState brief

Theme 4.0.0 · Feedback > States

Import `J3EmptyState` from `@j3w1/ui`.

Standard empty states add no tab stops of their own; controls placed in the actions slot keep their own keyboard behaviour and focus order. In the inline form, optional Retry and Dismiss buttons are native J3Button tab stops.

Exposed with role status (or alert when an inline empty state carries a danger state). The standard form renders v1.38's three-track action card (32 px decorative file icon hidden from assistive technology, bold heading title at 13 / 16 px, supporting caption or default slot at 11 / 16 px, and an actions slot in the trailing column that moves under the copy at 479 px and narrower) on the v5 canvas with a 1 px v5 line frame, 12 px padding and square corners. Hovering brightens the frame to v5 structure and lifts the icon in v5 active unless reduced motion is set. The compact inline form renders a frameless 56 px row with 4 / 8 px padding showing a J3Status chip, optional message, Retry button and Dismiss button. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3emptystate.md) · [JSON contract](../contracts/j3emptystate.json) · [Documentation](https://j3w1.github.io/theme/components/j3emptystate/)
