# @j3w1/ui 5.0.0-alpha.0 — focus rings

Theme 4.0.0

A component's own ring is 1 px solid v5 focus red, shown on keyboard focus only, never after a mouse click; a part built from another component draws that component's ring. Offsets are v1.38's exact values, outside or inside the part's edge. The check is packages/ui/tests/browser/focus.spec.mjs.

| Component | Part | Ring |
| --- | --- | --- |
| J3Cluster | none | no focusable element of its own |
| J3Grid | none | no focusable element of its own |
| J3Icon | none | no focusable element of its own |
| J3Kbd | none | no focusable element of its own |
| J3Match | none | no focusable element of its own |
| J3Popover | The default trigger | J3Button's ring |
| J3Popover | The panel, focused when it has no control of its own (tabindex -1) | no ring, as a programmatic focus target |
| J3Popover | The panel's scroll area viewport, when its content scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Provider | none | no focusable element of its own |
| J3ScrollArea | The viewport, when its content scrolls (tabindex 0) | 1 px solid v5 focus red, 3 px inside its edge |
| J3Stack | none | no focusable element of its own |
| J3Status | none | no focusable element of its own |
| J3Thumbnail | The zoom button | 1 px solid v5 focus red, 2 px outside its edge |
| J3Tooltip | none | no focusable element of its own |
| J3VirtualList | Its scroll area's viewport, when the list scrolls (tabindex 0) | J3ScrollArea's ring |
| J3Button | The button (secondary, tertiary and danger) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Button | A primary button, whose frame clears while the ring shows | 1 px solid v5 focus red, 1 px outside its edge |
| J3Field | none | no focusable element of its own |
| J3Fieldset | none | no focusable element of its own |
| J3TextField | The input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3TextField | The clear ×, while there is a value to clear | 1 px solid v5 focus red, 1 px inside its edge |
| J3Textarea | The textarea | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3NumberField | The input (the − and + buttons sit outside the tab order) | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3SearchField | The input | no ring; the field's 1 px frame turns v5 active red on any focus, keyboard or pointer |
| J3SearchField | The clear ×, while there is a query to clear | 1 px solid v5 focus red, 1 px inside its edge |
| J3Text | none | no focusable element of its own |
| J3RelativeTime | The time (tabindex 0) | 1 px solid v5 focus red, 2 px outside its edge |
