# @j3w1/ui 5.0.0-alpha.0 — J3StackBar brief

Theme 5.0.0-alpha.0 · Charts > Comparisons

Import `J3StackBar` from `@j3w1/ui`.

When populated, Tab reaches each legend segment button (a tertiary J3Button) in source order; Enter and Space emit select with that segment's item. Each legend button draws J3Button's 1 px solid v5 focus ring 2 px outside its edge on keyboard focus only, never after a mouse press. Empty and loading states add no tab stops.

Compares parts against one total in a 14 px bar on v5 raised with 4 px gaps and 3 px corners, using the warm-only chart series palette (no blue in chart series; optional item color overrides are restricted to approved v5 series role keys) and exposing role img with an aria-label summarizing every segment. Each segment is paired with a labelled tertiary J3Button in a wrapping legend cluster so inspection never depends on colour or aiming at thin bar segments, and the legend slot lets callers customise each entry. Under forced colours, each segment and legend dot keeps a CanvasText outline and distinct hatched pattern fills so segments stay distinguishable. When items are empty or total zero without a positive max, renders the resting 1 px v5 data-rule hairline track with a tabular "0" total in v5 money-label and a short caption (default "No allocation yet"), never a skeleton pill. loading delegates to a one-line J3Skeleton. Selection follows the provider and defaults to on for content.

[Example and API](../components/j3stackbar.md) · [JSON contract](../contracts/j3stackbar.json) · [Documentation](https://j3w1.github.io/theme/components/j3stackbar/)
