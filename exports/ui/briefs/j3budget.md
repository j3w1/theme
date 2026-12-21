# @j3w1/ui 5.0.0-alpha.0 — J3Budget brief

Theme 5.0.0-alpha.0 · Finance > Planning

Import `J3Budget` from `@j3w1/ui`.

Adds no focusable element or tab stop of its own.

Tracks spending against a limit inside a framed v5 canvas card with a J3Status pill (On track in color.v5.money-in, Near limit in color.v5.gold, or Over budget in color.v5.accent), a circular 84 x 84 px SVG ring (track in color.v5.track, aria-hidden) paired with tabular percentage text, and/or a role meter bar on color.v5.track with an optional pacePct marker in color.v5.heading framed by a 1 px color.v5.canvas border. Spent, limit, and remaining/over figures render through J3Money; under privacy mode (J3_PRIVACY_KEY or usePrivacyMode), J3Money masks currency figures and the role meter switches aria-valuemin/valuemax/valuenow to percentage scale (0–100) so spent and limit amounts never leak in DOM attributes or SSR HTML. Loading renders a three-line J3Skeleton with aria-busy; non-positive limits render the centred finance empty state on color.v5.data-rule (D-073). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3budget.md) · [JSON contract](../contracts/j3budget.json) · [Documentation](https://j3w1.github.io/theme/components/j3budget/)
