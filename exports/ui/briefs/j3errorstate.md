# @j3w1/ui 5.0.0-alpha.0 — J3ErrorState brief

Theme 4.0.0 · Feedback > States

Import `J3ErrorState` from `@j3w1/ui`.

Tab moves through Retry, any actions-slot controls, the Show details / Hide details toggle and Dismiss in source order. Enter and Space activate each button; toggling details updates aria-expanded and reveals or hides the linked details block.

Always exposed with role alert so assistive technology announces the error. The block form is centred vertically and horizontally within a 32ch copy measure (decision 287 / Analyst A35), rendering a 16 px decorative warning triangle in v5 danger with a soft v5 accent drop shadow, bold heading title at 13 / 20 px (defaulting to "Couldn’t finish"), rose message or default slot at 13 / 18 px, a primary Retry button, optional actions slot, a tertiary Show details / Hide details toggle wired to the details pre block with aria-expanded and aria-controls (and a rotating triangle indicator that turns v5 active when open), and an optional Dismiss button labelled "Dismiss". Technical details live in their own full-width left-aligned black monospace pre block with a 1 px v5 track frame at 12 / 18 px, never inside the message prose. The inline form renders one frameless 24 px quiet line with a 14 px danger warning icon, danger title, muted middot separator hidden from assistive technology and a heading-ink tertiary Retry button. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3errorstate.md) · [JSON contract](../contracts/j3errorstate.json) · [Documentation](https://j3w1.github.io/theme/components/j3errorstate/)
