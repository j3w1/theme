import { inject, onMounted, provide, shallowRef, watch, type InjectionKey, type Ref } from "vue";
import { returnFocus, useOverlay } from "./interaction";

/** Internal hook allowing composite wrappers (such as J3Menu) to name their single opener inside J3Popover's trigger slot. */
export const popupAnchorKey: InjectionKey<((trigger: HTMLElement | null) => HTMLElement | null) | null> = Symbol("j3-popup-anchor");
/** Internal hook (A130) allowing a framed composite owner (such as J3SplitButton) to name its outer placement box apart from the focus-returning trigger opener. */
export const popupPlacementAnchorKey: InjectionKey<((trigger: HTMLElement | null) => HTMLElement | null) | null> = Symbol("j3-popup-placement-anchor");
/** Internal hook (#586): a list popup (J3Select, J3Multiselect, J3Menu) puts its own J3ScrollArea straight in the panel, below a filter that stays put. */
export const popupOwnScrollKey: InjectionKey<boolean> = Symbol("j3-popup-own-scroll");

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
 *   viewport, is at least as wide as the anchor and at most 320 px, or 360 px for a picker's option list
 *   (less those margins), flips above when below is too short and above has more room, and is never taller than the room on its side;
 * - on a coarse pointer it is a bottom sheet instead (data-sheet), with no join. Its dim is a scrim: a transparent
 *   popover child of the panel marked data-j3-scrim, shown just before it, so in the top layer it lies under the
 *   panel and over the whole page. A press on the dim lands on the scrim, not the page: for the scrim's whole life,
 *   the leave fade included, its pointerdown is prevented (so focus stays put) and its pointerdown, touchstart,
 *   click and dblclick go no further. A press that began on the scrim stays its own after the scrim has left the page
 *   with the panel: its pointerup, click and dblclick, which would land on whatever is then under the finger, are
 *   stopped too (hold).
 *   Only a tap closes the sheet: the scrim's own click, while open, closes it (so a slow tap ends on it too) and
 *   returns focus to the anchor. A drag, a cancelled touch or a long press that ends without a click leaves it open,
 *   and a drag may scroll the page.
 *
 * It follows scroll (inside open shadow roots too), resize, the visual viewport and size changes of the panel and the
 * anchor. While anchored, not as a sheet, it calls close when the anchor leaves the screen or when the browser's
 * IntersectionObserver reports it wholly hidden by its scrolling or clipping ancestors (so containing blocks,
 * transforms, inline boxes, per-axis clipping and scrollers inside open shadow roots all follow the browser); a sheet
 * that turns anchored asks for a fresh report. Dismissal (Escape
 * on the top layer, a press outside the panel and the whole trigger) comes from useOverlay; Escape
 * returns focus to the anchor. With focus on (the default) opening moves
 * focus into the panel (popupFocus). id names the panel, for aria-controls.
 */

type Target = Readonly<Ref<HTMLElement | null | undefined>>;

/** Space kept between the panel and each edge of the visible viewport. */
export const POPUP_MARGIN = 6;
export const POPUP_MAX_WIDTH = 320;
/** A picker's option list may grow further before its rows end in an ellipsis (v1.38, A207). */
export const PICKER_MAX_WIDTH = 360;
/** A two-month date range calendar with quick picks needs room for two 224 px grids plus the preset rail (#1111). */
export const RANGE_POPUP_MAX_WIDTH = 680;
/** A frameless trigger's panel opens this far clear of it. */
export const POPUP_CLEAR = 2;
/** A framed trigger's panel overlaps its border by this much, so the two share one line. */
export const POPUP_JOIN = 1;

export interface PopupRect { top: number; bottom: number; left: number; right: number; width: number; height: number }
export interface PopupView { x: number; y: number; width: number; height: number }
export type PopupSide = "below" | "above";
export interface PopupPlacement { side: PopupSide; joined: boolean; left: number; top: number; maxHeight: number }

/** The horizontal margin, and the narrowest and widest the panel may be against this anchor. */
export function popupWidth(anchor: Pick<PopupRect, "width">, view: PopupView, limit = POPUP_MAX_WIDTH): { margin: number; min: number; max: number } {
  const margin = Math.max(0, Math.min(POPUP_MARGIN, (view.width - anchor.width) / 2));
  return { margin, min: anchor.width, max: Math.max(anchor.width, Math.min(limit, view.width - 2 * margin)) };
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

/**
 * Keeps a press that began on the scrim from reaching anything once the scrim has left the page: the panel goes at the
 * end of its leave fade, and a finger still down then would give its pointerup and click to whatever is under it. One
 * capture listener on the document, which every composed event passes before any shadow root, stops that pointer's
 * pointerup, click and, once that click has come, the dblclick a double tap ends with, while the scrim is gone. Other
 * pointers' events carry their own pointerId and pass, so a second finger or a mouse used meanwhile is not touched,
 * and its press does not end the guard: a second finger landing as this one lifts comes before this one's click. The
 * guard goes in the task after the click (the dblclick comes in the same task), with this pointer's pointercancel or
 * next press, or a second after its pointerup, so it never eats an unrelated click. Events a script makes are not
 * the finger's and pass.
 */
function hold(scrim: HTMLElement, id: number) {
  const doc = scrim.ownerDocument;
  const types = ["pointerdown", "pointerup", "pointercancel", "click", "dblclick"];
  let up = false;
  let clicked: EventTarget | null = null;
  // Once another pointer has gone down after this one lifted, an event with no pointerId (an older browser's click)
  // may be that pointer's, so it passes.
  let other = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const release = () => {
    clearTimeout(timer);
    for (const type of types) doc.removeEventListener(type, guard, true);
  };
  function guard(event: Event) {
    if (!event.isTrusted) return;
    const pointer = (event as PointerEvent).pointerId;
    if (event.type === "pointerdown") {
      if (pointer === id) release();
      else if (up) other = true;
      return;
    }
    // A dblclick has no pointerId: it is this press's only right after this press's click and on that click's own
    // target, so another pointer's double-click in the same frame keeps its dblclick.
    if (event.type === "dblclick" ? !clicked || event.composedPath()[0] !== clicked : pointer === undefined ? other : pointer !== id) return;
    if (!scrim.isConnected) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    if (event.type === "pointercancel") release();
    else if (event.type === "click") {
      clicked = event.composedPath()[0];
      clearTimeout(timer);
      timer = setTimeout(release);
    } else if (event.type === "pointerup" && !up) {
      up = true;
      timer = setTimeout(release, 1000);
    }
  }
  for (const type of types) doc.addEventListener(type, guard, true);
}

// The scrim takes every press for its whole life, so a tap during the leave fade, or the second of a double tap,
// reaches nothing. These are shared, so attaching them again on another opening adds nothing.
const swallow = (event: Event) => {
  event.preventDefault();
  event.stopPropagation();
  hold(event.currentTarget as HTMLElement, (event as PointerEvent).pointerId);
};
const stop = (event: Event) => event.stopPropagation();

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

export function usePopup(open: Readonly<Ref<boolean>>, trigger: Target, panel: Target, close: () => void, focus = true, anchorOverride?: Target) {
  const anchor = shallowRef<HTMLElement | null>(null);
  // Internal hook (A130): consume any composite placement override once at this popup so nested popups keep their own opener.
  const resolvePlacement = inject(popupPlacementAnchorKey, null);
  if (resolvePlacement) provide(popupPlacementAnchorKey, null);
  let placementAnchor: HTMLElement | null = null;
  const id = useOverlay(open, trigger, panel, close, anchor);
  let framed = false;
  let joined: HTMLElement | null = null;
  // Closes once per opening: a bound open its parent never clears would otherwise hear close again from each
  // later report.
  let ended = false;
  // Asks the browser for a fresh report on the anchor, when a sheet turns anchored.
  let reobserve: (() => void) | null = null;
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
    const head = placementAnchor ?? anchor.value;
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
    if ("sheet" in el.dataset) {
      delete el.dataset.sheet;
      reobserve?.();
    }
    el.style.removeProperty("bottom");
    const r = head.getBoundingClientRect();
    const picker = el.matches(".j3-select-popup > .j3-popover-panel");
    const rangeCal = el.matches(".j3-date-range-picker-popup > .j3-popover-panel");
    const limit = picker ? PICKER_MAX_WIDTH : rangeCal ? RANGE_POPUP_MAX_WIDTH : POPUP_MAX_WIDTH;
    const width = popupWidth(r, view, limit);
    // A picker may name a natural width in its styles. It widens the list, but never past the limit.
    el.style.minWidth = picker ? `max(${width.min}px, min(var(--_j3-natural-width, 0px), ${width.max}px))` : width.min + "px";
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
      // A composite frame can keep its own seam. Only paint the overhangs on its panel.
      if (head.matches(".j3-multiselect-trigger")) {
        el.style.setProperty("--_j3-over-left", Math.max(0, r.left - place.left) + "px");
        el.style.setProperty("--_j3-over-right", Math.max(0, place.left + box.width - r.right) + "px");
      }
      joined = head;
    } else unjoin();
  }

  onMounted(() => watch([open, panel], ([shown, el], _, cleanup) => {
    if (!shown || !el) return;
    ended = false;
    const head = anchorOverride?.value ?? headOf(trigger.value);
    anchor.value = head;
    const box = resolvePlacement?.(trigger.value ?? null) ?? head;
    placementAnchor = box;
    framed = isFramedTrigger(box);
    // Shown first, so the panel lies above it. Its events pass through the panel, so useOverlay counts them inside.
    const scrim = el.querySelector<HTMLElement>(":scope > [data-j3-scrim]");
    scrim?.showPopover?.();
    el.showPopover?.();
    position();
    const sources = [window, window.visualViewport].filter(Boolean) as EventTarget[];
    const scrollers = [...sources, ...shadowRootsOf(box)];
    for (const source of sources) source.addEventListener("resize", position);
    for (const source of scrollers) source.addEventListener("scroll", position, true);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(position) : null;
    observer?.observe(el);
    if (box) observer?.observe(box);
    // Closing waits for the browser's own observation of the anchor: its first report comes after layout, so a
    // popover is never closed on a guess before then. Only an anchored panel follows its anchor; a sheet stays open
    // when the page scrolls or an on-screen keyboard shrinks the viewport.
    const visibility = box && typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
      if (open.value && entries.length && !entries[entries.length - 1].isIntersecting && !("sheet" in el.dataset)) end();
    }) : null;
    if (box) visibility?.observe(box);
    // Observing again queues a fresh first report, so a sheet that turns anchored is closed only if its anchor is
    // still hidden then.
    if (box && visibility) reobserve = () => {
      visibility.unobserve(box);
      visibility.observe(box);
    };
    // These stay with the scrim until it leaves the page; only the close goes when the popup closes.
    scrim?.addEventListener("pointerdown", swallow);
    scrim?.addEventListener("touchstart", stop, { passive: true });
    scrim?.addEventListener("click", stop);
    scrim?.addEventListener("dblclick", stop);
    const dismiss = () => {
      end();
      returnFocus(head);
    };
    scrim?.addEventListener("click", dismiss);
    if (focus && open.value) popupFocus(el);
    cleanup(() => {
      scrim?.removeEventListener("click", dismiss);
      unjoin();
      placementAnchor = null;
      observer?.disconnect();
      visibility?.disconnect();
      for (const source of sources) source.removeEventListener("resize", position);
      for (const source of scrollers) source.removeEventListener("scroll", position, true);
      reobserve = null;
    });
  }, { immediate: true, flush: "post" }));

  return { id, anchor, position };
}
