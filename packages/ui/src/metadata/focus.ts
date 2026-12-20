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
  // J3IconButton is a J3Button and draws its ring (v1.38: 2 px out on the tertiary and secondary specimens, by a real
  // Tab). Inside a table, menu or button row v1.38 insets a .btn ring 3 px (html:3454) and inside a toolbar row 1 px
  // (html:3596), measured -3 px on J3DataTable's filter-clear button; its toolbars and menus hold no icon button. Those
  // insets belong to the containers, which come later. J3Link: 2 px out (html:1007), by a real Tab on the standalone
  // and the prose link.
  J3IconButton: [
    { part: "The button, a J3Button with no label", selector: "button.j3-icon-button", ring: "J3Button" },
  ],
  J3Link: [
    { part: "The link (a disabled link has no destination and takes no focus)", selector: "a.j3-link[href]", ring: { offset: 2 } },
  ],
  // C2 components (C2 coordinator).
} as const satisfies Record<string, readonly J3FocusPart[]>;

export type J3FocusTableComponent = keyof typeof focusRings;
