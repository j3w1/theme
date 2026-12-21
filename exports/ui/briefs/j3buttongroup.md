# @j3w1/ui 5.0.0-alpha.0 — J3ButtonGroup brief

Theme 5.0.0-alpha.0 · Actions > Buttons

Import `J3ButtonGroup` from `@j3w1/ui`.

Tab and Shift+Tab visit independent buttons in source order, skipping disabled members. Enter and Space activate the focused button. Busy members stay in the sequence and ignore activation. Arrow keys do not move focus. The keyboard ring sits 3 px inside each member and clears on a mouse press.

Name the group with label or aria-labelledby. Place J3Button and J3ToggleButton children in the default slot. Each member keeps its own accessible name and state. The group draws one 1 px structure frame around a single row of 22 px text buttons. A long row scrolls horizontally within its frame. A label wider than the available space ends in an ellipsis and wraps in full on keyboard focus. Labelled group members draw their icon at up to 16 px: an img, or an svg with a viewBox, wrapped or not, is scaled down to fit and keeps its proportions. An svg without a viewBox keeps its own size: if it is taller than 22 px it spills past the member over the group's frame at rest without being clipped, and if it is larger than 16 px it makes the member grow on keyboard focus, so give icons a viewBox. Icon-only members keep their icon's size. Toggle labels reserve their bold width and pressed primary toggles keep the primary fill. A 1 px gradient separates unfilled neighbours. Disabled labels fade to 38% while joins stay visible. A loading button keeps its width, shows a 12 px arc and sets aria-busy and aria-disabled. Announce progress in a nearby status region. Group selection follows the provider and defaults to off.

[Example and API](../components/j3buttongroup.md) · [JSON contract](../contracts/j3buttongroup.json) · [Documentation](https://j3w1.github.io/theme/components/j3buttongroup/)
