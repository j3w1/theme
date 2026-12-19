import { onMounted, shallowRef, watch, type Ref } from "vue";
import { pressInside, useOverlay } from "./interaction";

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
 * It follows scroll (inside shadow roots too), resize, the visual viewport and size changes of the panel and the
 * anchor. While anchored, not as a sheet, it calls close when the anchor leaves the screen or when the browser's
 * IntersectionObserver reports it wholly hidden by its scrolling or clipping ancestors (so containing blocks,
 * transforms, inline boxes, per-axis clipping and scrollers inside shadow roots all follow the browser); a sheet that
 * turns anchored while that report stands closes. A press on a sheet's backdrop closes it without its click reaching
 * the page. Dismissal (Escape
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

// Scroll events do not leave a shadow tree, so a scroller in one is heard on its shadow root. Walks the flat tree,
// so a trigger slotted into a shadow scroller counts too.
function shadowRootsOf(node: Element | null): ShadowRoot[] {
  const roots = new Set<ShadowRoot>();
  let current = node;
  while (current) {
    const root = current.getRootNode() as Document | ShadowRoot;
    const shadow = root.nodeType === Node.DOCUMENT_FRAGMENT_NODE && "host" in root ? root : null;
    if (shadow) roots.add(shadow);
    current = current.assignedSlot ?? current.parentElement ?? shadow?.host ?? null;
  }
  return [...roots];
}

// The sheet's dim backdrop covers the page, so the click that follows a press on it is spent on closing the
// sheet. The next press or key clears the guard, so a gesture that never clicks cannot eat a later click.
function spendNextClick(doc: Document, press: Event) {
  const spend = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    clear(event);
  };
  // The press that armed the guard still has the document ahead of it.
  const clear = (event: Event) => {
    if (event === press) return;
    doc.removeEventListener("click", spend, true);
    doc.removeEventListener("pointerdown", clear, true);
    doc.removeEventListener("keydown", clear, true);
  };
  doc.addEventListener("click", spend, true);
  doc.addEventListener("pointerdown", clear, true);
  doc.addEventListener("keydown", clear, true);
}

export function usePopup(open: Readonly<Ref<boolean>>, trigger: Target, panel: Target, close: () => void, focus = true) {
  const anchor = shallowRef<HTMLElement | null>(null);
  const id = useOverlay(open, trigger, panel, close, anchor);
  let framed = false;
  let joined: HTMLElement | null = null;
  // Closes once per opening: a bound open its parent never clears would otherwise hear close again from each
  // later report.
  let ended = false;
  // The browser's last report that the anchor is wholly hidden, kept so a sheet that turns anchored closes.
  let hidden = false;
  const end = () => {
    if (ended) return;
    ended = true;
    unjoin();
    close();
  };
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
    // A sheet turning anchored (the pointer changed) while the browser reports its anchor hidden closes.
    if (hidden) {
      end();
      return;
    }
    delete el.dataset.sheet;
    el.style.removeProperty("bottom");
    const r = head.getBoundingClientRect();
    const width = popupWidth(r, view);
    el.style.minWidth = width.min + "px";
    el.style.maxWidth = width.max + "px";
    const box = el.getBoundingClientRect();
    const place = popupPlace(r, { width: box.width, height: natural(el, box.height) }, view, framed);
    if (!place) {
      end();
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
    ended = false;
    hidden = false;
    const head = headOf(trigger.value);
    anchor.value = head;
    framed = isFramedTrigger(head);
    el.showPopover?.();
    position();
    const sources = [window, window.visualViewport].filter(Boolean) as EventTarget[];
    const scrollers = [...sources, ...shadowRootsOf(head)];
    for (const source of sources) source.addEventListener("resize", position);
    for (const source of scrollers) source.addEventListener("scroll", position, true);
    // On the window, ahead of the overlay's own outside press, which closes the popup and drops this listener.
    const doc = el.ownerDocument;
    const win = doc.defaultView ?? window;
    const backdrop = (event: PointerEvent) => {
      const path = event.composedPath();
      if ("sheet" in el.dataset && !pressInside(path, el) && !(trigger.value && pressInside(path, trigger.value))) spendNextClick(doc, event);
    };
    win.addEventListener("pointerdown", backdrop, true);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(position) : null;
    observer?.observe(el);
    if (head) observer?.observe(head);
    // Closing waits for the browser's own observation of the anchor: its first report comes after layout, so a
    // popover is never closed on a guess before then. Only an anchored panel follows its anchor; a sheet stays open
    // when the page scrolls or an on-screen keyboard shrinks the viewport.
    const visibility = head && typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
      if (!entries.length) return;
      hidden = !entries[entries.length - 1].isIntersecting;
      if (open.value && hidden && !("sheet" in el.dataset)) end();
    }) : null;
    if (head) visibility?.observe(head);
    if (focus && open.value) popupFocus(el);
    cleanup(() => {
      unjoin();
      observer?.disconnect();
      visibility?.disconnect();
      for (const source of sources) source.removeEventListener("resize", position);
      for (const source of scrollers) source.removeEventListener("scroll", position, true);
      win.removeEventListener("pointerdown", backdrop, true);
    });
  }, { immediate: true, flush: "post" }));

  return { id, anchor, position };
}
