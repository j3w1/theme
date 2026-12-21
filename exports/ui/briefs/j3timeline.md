# @j3w1/ui 5.0.0-alpha.0 — J3Timeline brief

Theme 5.0.0-alpha.0 · Data display > Lists

Import `J3Timeline` from `@j3w1/ui`.

Adds no tab stop of its own. Controls placed inside the #item slot keep their own keyboard order and focus rings.

Renders an ordered list (ol) of milestones or scheduled work with 13 / 18 px mono typography (D-061 rem products). The active step matched by current sets aria-current="step" with bold v5 heading text; progress and stepper modes draw 10 px circular progress nodes (money-in ✓ for done, accent dot with a 2 px canvas inner ring for current, hollow edge ring and muted text for pending), horizontal stepper mode connects adjacent steps with 1 px v5 line rules, meta lines render as muted 11 / 16 px rows under the title in a subgrid, and day mode plots bounded 0–24 hour accent bars on 4 px v5 track lanes (aria-hidden). Selection follows the provider and defaults to on for content.

[Example and API](../components/j3timeline.md) · [JSON contract](../contracts/j3timeline.json) · [Documentation](https://j3w1.github.io/theme/components/j3timeline/)
