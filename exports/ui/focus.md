# @j3w1/ui 5.0.0-alpha.0 — focus rings

Theme 5.0.0-alpha.0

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
| J3Checkbox | The row's button: the box and its label | 1 px solid v5 focus red, 1 px outside its edge |
| J3Switch | The switch row: the track and its label | 1 px solid v5 focus red, 2 px outside its edge |
| J3Text | none | no focusable element of its own |
| J3RelativeTime | The time (tabindex 0) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Badge | A toggle badge (when pressed is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Badge | The remove button (when removable) | J3Button's ring |
| J3Chip | A toggle chip (when pressed is set) | 1 px solid v5 focus red, 2 px outside its edge |
| J3Chip | The remove button (when removable is set) | 1 px solid v5 focus red, 0 px outside its edge |
| J3Avatar | none | no focusable element of its own |
| J3Skeleton | none | no focusable element of its own |
| J3LoadingIndicator | none | no focusable element of its own |
| J3Progress | The retry button on a failed item | J3Button's ring |
| J3RouteProgress | none | no focusable element of its own |
| J3Money | none | no focusable element of its own |
| J3CurrencyCoin | none | no focusable element of its own |
| J3EmptyState | The inline details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3EmptyState | The inline Retry button | J3Button's ring |
| J3EmptyState | The inline Dismiss button | J3Button's ring |
| J3ErrorState | The Retry button (primary J3Button) | 1 px solid v5 focus red, 1 px outside its edge |
| J3ErrorState | The inline Retry button (tertiary J3Button) | J3Button's ring |
| J3ErrorState | The Show details toggle button | J3Button's ring |
| J3ErrorState | The Dismiss button | J3Button's ring |
| J3WaitState | The details toggle button | 1 px solid v5 focus red, 1 px inside its edge |
| J3WaitState | The Retry button | J3Button's ring |
| J3WaitState | The Dismiss button | J3Button's ring |
| J3MessageBubble | A reply quote button | 1 px solid v5 focus red, 3 px inside its edge |
| J3MessageBubble | A media grid photo button | 1 px solid v5 focus red, 2 px inside its edge |
| J3MessageBubble | A validated link card anchor | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | The forward button | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | A reaction chip button | 1 px solid v5 focus red, 2 px outside its edge |
| J3MessageBubble | The Retry button on a failed message | J3Button's ring |
| J3MessageList | Its scroll area's viewport, when the thread scrolls (tabindex 0) | J3ScrollArea's ring |
| J3MessageList | The Load earlier button (when hasMore is set) | J3Button's ring |
| J3MessageList | A message selection checkbox (when selection is enabled) | 1 px solid v5 focus red, 1 px outside its edge |
| J3MessageList | The jump-to-latest button | 1 px solid v5 focus red, 2 px outside its edge |
