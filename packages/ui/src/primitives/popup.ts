import { onMounted, shallowRef, watch, type Ref } from "vue";
import { useOverlay } from "./interaction";

/*
 * The anchored popup: the placement shared by J3Popover and, later, the pickers and J3HoverCard.
 *
 *   const { id, anchor } = usePopup(open, trigger, panel, close, focus?)
 *
 * open is the popup's state; trigger wraps whatever opens it and panel is a popover="manual" element
 * rendered while open. Once both exist the panel is shown in the top layer and placed against the
 * anchor (the first button, input, link or tabindex element in trigger, else trigger itself):
 *
 * - a framed anchor (a visible top border) joins it: the panel overlaps it by 1 px, and while open the
 *   anchor carries data-j3-join (below or above) so it takes the control border;
 * - a frameless anchor gets the panel 2 px clear;
 * - either way the panel aligns to the anchor's left edge, shifts to stay 6 px inside the visible
 *   viewport, is at least as wide as the anchor and at most 320 px (less those margins), flips above
 *   when below is too short and above has more room, and is never taller than the room on its side;
 * - on a coarse pointer it is a bottom sheet instead (data-sheet), with no join.
 *
 * It follows scroll, resize, the visual viewport and size changes of the panel and the anchor, and
 * calls close when the anchor leaves the screen or scrolls out of a clipping ancestor. Dismissal (Escape
 * on the top layer, a press outside the panel and the whole trigger) comes from useOverlay; Escape
 * returns focus to the anchor. With focus on (the default) opening moves
 * focus into the panel (popupFocus). id names the panel, for aria-controls.
 */

type Target = Readonly<Ref<HTMLElement | null | undefined>>;

/** Space kept between the panel and each edge of the visible viewport. */
export const POPUP_MARGIN = 6;
export const POPUP_MAX_WIDTH = 320;
/** A frameless trigger's panel opens this far clear of it. */
export const POPUP_CLEAR = 2;
/** A framed trigger's panel overlaps its border by this much, so the two share one line. */
export const POPUP_JOIN = 1;

export interface PopupRect { top: number; bottom: number; left: number; right: number; width: number; height: number }
export interface PopupView { x: number; y: number; width: number; height: number }
export type PopupSide = "below" | "above";
export interface PopupPlacement { side: PopupSide; joined: boolean; left: number; top: number; maxHeight: number }

/** The horizontal margin, and the narrowest and widest the panel may be against this anchor. */
export function popupWidth(anchor: Pick<PopupRect, "width">, view: PopupView): { margin: number; min: number; max: number } {
  const margin = Math.max(0, Math.min(POPUP_MARGIN, (view.width - anchor.width) / 2));
  return { margin, min: anchor.width, max: Math.max(anchor.width, Math.min(POPUP_MAX_WIDTH, view.width - 2 * margin)) };
}

/**
 * Where the panel goes, given its natural size (its width already bounded by popupWidth). Null when
 * the anchor is off screen, so the popup closes rather than float away from it.
 */
export function popupPlace(anchor: PopupRect, size: { width: number; height: number }, view: PopupView, framed: boolean): PopupPlacement | null {
  if (!anchor.width || !anchor.height || anchor.bottom <= view.y || anchor.top >= view.y + view.height
    || anchor.right <= view.x || anchor.left >= view.x + view.width) return null;
  const gap = framed ? -POPUP_JOIN : POPUP_CLEAR;
  const below = view.y + view.height - POPUP_MARGIN - (anchor.bottom + gap);
  const above = anchor.top - gap - (view.y + POPUP_MARGIN);
  const up = size.height > below && above > below;
  const maxHeight = Math.max(0, up ? above : below);
  const height = Math.min(size.height, maxHeight);
  const { margin } = popupWidth(anchor, view);
  const left = Math.max(view.x + margin, Math.min(anchor.left, view.x + view.width - margin - size.width));
  return { side: up ? "above" : "below", joined: framed, left, top: up ? anchor.top - gap - height : anchor.bottom + gap, maxHeight };
}

/**
 * The element the panel anchors to: the trigger's first control, else its first element (the trigger
 * wrapper itself has no box), else the trigger.
 */
export function headOf(trigger: HTMLElement | null | undefined): HTMLElement | null {
  return trigger?.querySelector<HTMLElement>("button, input, a, [tabindex]")
    ?? (trigger?.firstElementChild as HTMLElement | null | undefined) ?? trigger ?? null;
}

export interface PopupClip { top: number; bottom: number; left: number; right: number }

/** True when the anchor lies wholly outside the area its clipping ancestors leave visible. */
export function popupClipped(anchor: PopupRect, clip: PopupClip): boolean {
  return anchor.bottom <= clip.top || anchor.top >= clip.bottom || anchor.right <= clip.left || anchor.left >= clip.right;
}

// The visible area its scrolling or clipping ancestors leave the anchor: the intersection of their padding
// boxes, walking out through slots and shadow hosts. The page itself is the viewport check's job, and a
// fixed ancestor is the last one that can clip.
function clipOf(head: HTMLElement): PopupClip {
  const clip = { top: -Infinity, bottom: Infinity, left: -Infinity, right: Infinity };
  const doc = head.ownerDocument;
  let current: Element | null = head.assignedSlot ?? head.parentElement ?? ((head.getRootNode() as ShadowRoot).host ?? null);
  while (current && current !== doc.body && current !== doc.documentElement) {
    const style = getComputedStyle(current);
    if (style.display !== "contents" && /auto|scroll|hidden|clip/.test(style.overflowX + style.overflowY)) {
      const box = current.getBoundingClientRect();
      const left = box.left + current.clientLeft;
      const top = box.top + current.clientTop;
      clip.left = Math.max(clip.left, left);
      clip.top = Math.max(clip.top, top);
      clip.right = Math.min(clip.right, left + current.clientWidth);
      clip.bottom = Math.min(clip.bottom, top + current.clientHeight);
    }
    if (style.position === "fixed") break;
    current = current.assignedSlot ?? current.parentElement ?? ((current.getRootNode() as ShadowRoot).host ?? null);
  }
  return clip;
}

/** A trigger with a visible top border is framed, so its panel joins it. */
export function isFramedTrigger(anchor: HTMLElement | null | undefined): boolean {
  if (!anchor) return false;
  const style = getComputedStyle(anchor);
  return parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none" && style.borderTopStyle !== "hidden"
    && style.borderTopColor !== "transparent" && style.borderTopColor !== "rgba(0, 0, 0, 0)";
}

const coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

/**
 * Focus the first input, menu item or option, else the first button or link, else the panel itself. Any
 * [tabindex="0"] is not taken, since the panel's own scroll viewport is one. On a
 * coarse pointer an input is not focused, so the on-screen keyboard does not cover the sheet; the panel
 * takes focus instead.
 */
export function popupFocus(panel: HTMLElement) {
  const target = panel.querySelector<HTMLElement>('input:not([type="hidden"], :disabled), [role="menuitem"][tabindex="0"], [role="option"][tabindex="0"]')
    ?? panel.querySelector<HTMLElement>("button:not(:disabled), a[href]") ?? panel;
  (coarse() && target.matches("input") ? panel : target).focus({ preventScroll: true });
}

function visible(): PopupView {
  const visual = window.visualViewport;
  const root = document.documentElement;
  return {
    x: visual?.offsetLeft ?? 0,
    y: visual?.offsetTop ?? 0,
    width: Math.min(visual?.width ?? innerWidth, root.clientWidth),
    height: Math.min(visual?.height ?? innerHeight, root.clientHeight),
  };
}

// The panel's height with its scroll area showing all of its content, without resizing the panel (which
// would lose the scroll position).
function natural(panel: HTMLElement, height: number) {
  const viewport = panel.querySelector<HTMLElement>(":scope > .j3-scroll-area > .j3-scroll-area-viewport");
  return viewport ? height - viewport.clientHeight + viewport.scrollHeight : height - panel.clientHeight + panel.scrollHeight;
}

export function usePopup(open: Readonly<Ref<boolean>>, trigger: Target, panel: Target, close: () => void, focus = true) {
  const anchor = shallowRef<HTMLElement | null>(null);
  const id = useOverlay(open, trigger, panel, close, anchor);
  let framed = false;
  let joined: HTMLElement | null = null;
  const unjoin = () => {
    joined?.removeAttribute("data-j3-join");
    joined = null;
  };

  function position() {
    const el = panel.value;
    const head = anchor.value;
    if (!el || !head || !open.value) return;
    const view = visible();
    if (coarse()) {
      unjoin();
      el.dataset.sheet = "";
      el.dataset.side = "below";
      delete el.dataset.attach;
      for (const prop of ["left", "top", "min-width", "max-width"]) el.style.removeProperty(prop);
      // Sit on the on-screen keyboard rather than under it.
      el.style.bottom = Math.max(0, innerHeight - view.y - view.height) + "px";
      el.style.maxHeight = Math.max(0, view.height - 2 * POPUP_MARGIN) + "px";
      return;
    }
    delete el.dataset.sheet;
    el.style.removeProperty("bottom");
    const r = head.getBoundingClientRect();
    const width = popupWidth(r, view);
    el.style.minWidth = width.min + "px";
    el.style.maxWidth = width.max + "px";
    const box = el.getBoundingClientRect();
    const place = popupClipped(r, clipOf(head)) ? null : popupPlace(r, { width: box.width, height: natural(el, box.height) }, view, framed);
    if (!place) {
      unjoin();
      close();
      return;
    }
    el.dataset.side = place.side;
    el.dataset.attach = place.joined ? "join" : "detached";
    el.style.maxHeight = place.maxHeight + "px";
    el.style.left = place.left + "px";
    el.style.top = place.top + "px";
    if (place.joined) {
      if (joined !== head) unjoin();
      head.dataset.j3Join = place.side;
      joined = head;
    } else unjoin();
  }

  onMounted(() => watch([open, panel], ([shown, el], _, cleanup) => {
    if (!shown || !el) return;
    const head = headOf(trigger.value);
    anchor.value = head;
    framed = isFramedTrigger(head);
    el.showPopover?.();
    position();
    const sources = [window, window.visualViewport].filter(Boolean) as EventTarget[];
    for (const source of sources) {
      source.addEventListener("resize", position);
      source.addEventListener("scroll", position, true);
    }
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(position) : null;
    observer?.observe(el);
    if (head) observer?.observe(head);
    if (focus && open.value) popupFocus(el);
    cleanup(() => {
      unjoin();
      observer?.disconnect();
      for (const source of sources) {
        source.removeEventListener("resize", position);
        source.removeEventListener("scroll", position, true);
      }
    });
  }, { immediate: true, flush: "post" }));

  return { id, anchor, position };
}
