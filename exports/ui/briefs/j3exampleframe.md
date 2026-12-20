# @j3w1/ui 5.0.0-alpha.0 — J3ExampleFrame brief

Theme 5.0.0-alpha.0 · Docs kit > Page content

Import `J3ExampleFrame` from `@j3w1/ui/docs`.

Tab reaches the Show code / Hide code toggle button and, when playground is set, the Open in Playground anchor in source order. Enter and Space toggle the collapsible source panel and update aria-expanded; while expanded, Tab continues into the source panel's J3Code controls. The toggle draws J3Button's 1 px solid v5 focus ring 2 px outside its edge and the Playground link draws a 1 px solid v5 focus ring 2 px outside its edge, on keyboard focus only.

Shipped from the optional @j3w1/ui/docs subpath so app bundles never pay for docs-kit chrome. Pairs a live example in the default slot (falling back to a "Live example" span; a block div stage child takes 12 px padding) on the v5 canvas inside a 1 px v5 line frame with a 32 px action bar (0 12 px padding, 8 px gap, top 1 px v5 line border) and a collapsible source panel (8 px padding, 8 px grid gap, top 1 px v5 line border, hidden via display: none when collapsed so server and client DOM match). The tertiary J3Button with code icon toggles Show code / Hide code, exposes aria-expanded, and emits toggle with the next boolean state while syncing reactively with the expanded prop. When playground is set, an anchor links to its normalized local # hash with 11 / 24 px caption typography (D-061 rem products) in v5 rose (v5 heading on hover, focus-visible and active) and an arrow J3Icon that shifts 2 px right on hover over v5.motion-fast (still under prefers-reduced-motion or provider motion reduce). The source slot overrides the default J3Code (lang="vue") block. Content selection follows the provider and defaults to on; action bar chrome stays non-selectable.

[Example and API](../components/j3exampleframe.md) · [JSON contract](../contracts/j3exampleframe.json) · [Documentation](https://j3w1.github.io/theme/components/j3exampleframe/)
