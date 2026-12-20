/**
 * Where each component draws its keyboard focus ring (spec focus.ring). A component's own ring is 1 px solid
 * v5 focus red (--color-v5-focus), shown on keyboard focus only, never after a mouse click; a part built from
 * another component draws that component's ring. The offset is in pixels: positive outside the part's border box,
 * negative inside it.
 *
 * Offsets are v1.38's exact values, measured in Chromium from the final cascade of the v1.38 distribution's
 * theme.css (checked against its SHA256SUMS) with v1.38's markup for each part:
 * - the scroll area's .viewport: -3 px (inside, so a ring on a clipped viewport is never cut off);
 * - the thumbnail's button.j3-thumb: 2 px (outside, the default);
 * - J3Button's button.btn: 2 px for secondary, tertiary and danger, and 1 px for primary, whose frame turns
 *   transparent while the ring shows (theme.css:1512).
 *
 * A component with no parts adds no focusable element of its own. A part with ring null is a programmatic focus
 * target (tabindex -1) and shows no ring. A part whose ring is another component's name draws that component's ring.
 */
export type J3FocusRing = { offset: number } | null | "J3Button" | "J3ScrollArea";

export interface J3FocusPart {
  /** What the part is, for the docs. */
  part: string;
  /** The part's selector inside the component's root element, for the check. */
  selector: string;
  ring: J3FocusRing;
}

export const focusRings = {
  J3Cluster: [],
  J3Grid: [],
  J3Icon: [],
  J3Kbd: [],
  J3Match: [],
  J3Popover: [
    { part: "The default trigger", selector: ".j3-popover-trigger > .j3-button", ring: "J3Button" },
    { part: "The panel, focused when it has no control of its own (tabindex -1)", selector: ".j3-popover-panel", ring: null },
    { part: "The panel's scroll area viewport, when its content scrolls (tabindex 0)", selector: ".j3-popover-panel .j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  J3Provider: [],
  J3ScrollArea: [
    { part: "The viewport, when its content scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: { offset: -3 } },
  ],
  J3Stack: [],
  J3Status: [],
  J3Thumbnail: [
    { part: "The zoom button", selector: "button.j3-thumbnail", ring: { offset: 2 } },
  ],
  J3Tooltip: [],
  J3VirtualList: [
    { part: "Its scroll area's viewport, when the list scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
  ],
  // C1 components (C1 coordinator).
  J3Button: [
    { part: "The button (secondary, tertiary and danger)", selector: "button.j3-button:not(.j3-button--primary)", ring: { offset: 2 } },
    { part: "A primary button, whose frame clears while the ring shows", selector: "button.j3-button--primary", ring: { offset: 1 } },
  ],
  J3Field: [],
  J3Fieldset: [],
  // v1.38 html:1006 (.j3-check [role=checkbox]:focus-visible), measured on the real J3Checkbox under Tab.
  J3Checkbox: [
    { part: "The row's button: the box and its label", selector: "button.j3-checkbox-control", ring: { offset: 1 } },
  ],
  // v1.38 html:3453 (.toggle[role=switch]:focus-visible, outline-offset 2px !important), measured on the real J3Switch.
  J3Switch: [
    { part: "The switch row: the track and its label", selector: "button.j3-switch", ring: { offset: 2 } },
  ],
  // C2 components (C2 coordinator).
  J3Text: [],
  J3RelativeTime: [
    { part: "The time (tabindex 0)", selector: "time.j3-relative-time-label", ring: { offset: 2 } },
  ],
  // C3 components (C3 coordinator).
  J3Badge: [
    { part: "A toggle badge (when pressed is set)", selector: "button.j3-badge", ring: { offset: 2 } },
    { part: "The remove button (when removable)", selector: ".j3-badge-remove", ring: "J3Button" },
  ],
  J3Chip: [
    { part: "A toggle chip (when pressed is set)", selector: "button.j3-chip", ring: { offset: 2 } },
    { part: "The remove button (when removable is set)", selector: "button.j3-chip-remove", ring: { offset: 0 } },
  ],
  J3Avatar: [],
  J3Skeleton: [],
  J3LoadingIndicator: [],
  J3Progress: [
    { part: "The retry button on a failed item", selector: ".j3-progress-item-actions > .j3-button", ring: "J3Button" },
  ],
  J3RouteProgress: [],
  J3Money: [],
  J3CurrencyCoin: [],
  J3EmptyState: [
    { part: "The inline details toggle button", selector: "button.j3-empty-state-details-toggle", ring: { offset: -1 } },
    { part: "The inline Retry button", selector: "button.j3-empty-state-retry", ring: "J3Button" },
    { part: "The inline Dismiss button", selector: "button.j3-empty-state-close", ring: "J3Button" },
  ],
  J3ErrorState: [
    { part: "The Retry button (primary J3Button)", selector: "button.j3-error-state-retry", ring: { offset: 1 } },
    { part: "The inline Retry button (tertiary J3Button)", selector: "button.j3-error-state-quiet-retry", ring: "J3Button" },
    { part: "The Show details toggle button", selector: "button.j3-error-state-toggle", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-error-state-close", ring: "J3Button" },
  ],
  // Private inline details toggle matches v1.38 html:4677 (outline-offset -1 px); swapped for J3Disclosure when C2-10 lands.
  J3WaitState: [
    { part: "The details toggle button", selector: "button.j3-wait-state-details-toggle", ring: { offset: -1 } },
    { part: "The Retry button", selector: "button.j3-wait-state-retry", ring: "J3Button" },
    { part: "The Dismiss button", selector: "button.j3-wait-state-close", ring: "J3Button" },
  ],
  // C4 components (C4 coordinator).
  J3MessageBubble: [
    { part: "A reply quote button", selector: "button.j3-message-bubble-quote", ring: { offset: -3 } },
    { part: "A media grid photo button", selector: "button.j3-message-bubble-media-cell", ring: { offset: -2 } },
    { part: "A validated link card anchor", selector: "a.j3-message-bubble-link-card", ring: { offset: 2 } },
    { part: "The forward button", selector: "button.j3-message-bubble-forward", ring: { offset: 2 } },
    { part: "A reaction chip button", selector: "button.j3-message-bubble-reaction", ring: { offset: 2 } },
    { part: "The Retry button on a failed message", selector: ".j3-message-bubble-failed-row > .j3-button", ring: "J3Button" },
  ],
  J3MessageList: [
    { part: "Its scroll area's viewport, when the thread scrolls (tabindex 0)", selector: ".j3-scroll-area-viewport", ring: "J3ScrollArea" },
    { part: "The Load earlier button (when hasMore is set)", selector: "button.j3-message-list-older", ring: "J3Button" },
    { part: "A message selection checkbox (when selection is enabled)", selector: ".j3-message-list-slot > .j3-checkbox > button.j3-checkbox-control", ring: { offset: 1 } },
    { part: "The jump-to-latest button", selector: "button.j3-message-list-latest", ring: { offset: 2 } },
  ],
} as const satisfies Record<string, readonly J3FocusPart[]>;

export type J3FocusTableComponent = keyof typeof focusRings;
