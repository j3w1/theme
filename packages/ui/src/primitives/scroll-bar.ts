import { computed, onBeforeUnmount, onMounted, reactive, ref, type Ref } from "vue";
import { SCROLL, scrollTrack, type ScrollTrack } from "../metadata/scroll-area";

/**
 * Embedded controls with their own keyboard navigation supply the scroll area's Tab stop (true). "resize" keeps the
 * area's own Tab stop and only measures its content a frame later, for content whose height follows the bar's room.
 */
export const embeddedScroll = Symbol("j3-embedded-scroll");

export interface ScrollBarOptions {
  /** The element that scrolls. */
  view: Readonly<Ref<HTMLElement | null>>;
  /** The main axis is horizontal. */
  horizontal: () => boolean;
  /** A vertical main axis also draws the horizontal track. */
  both: () => boolean;
  /** Some axis scrolls at all (default true); when false the bar draws nothing and hands nothing on. */
  scrolls?: () => boolean;
  /** The provider or plugin asks for reduced motion. */
  reduce: () => boolean;
  /** Elements whose size changes re-measure the bar (the view is always one). */
  observe?: () => (Element | null | undefined)[];
  /** In an auto-sized rail, mounting a gutter changes the observed content height. */
  deferResize?: boolean;
  /** Keep the last measured tracks while the viewport itself is hidden (display: none). */
  keepHidden?: boolean;
  /** Runs after every measure. */
  measured?: () => void;
}

export type ScrollBar = ReturnType<typeof useScrollBar>;

/** The j3w1 bar's behaviour on one scrolling element: J3ScrollArea and v-j3-scroll draw it with ScrollGutters. */
export function useScrollBar(options: ScrollBarOptions) {
  const { view, horizontal, both } = options;
  const active = () => options.scrolls?.() ?? true;
  const reduced = () => options.reduce() || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const main = reactive({ size: 0, total: 0, offset: 0 });
  const cross = reactive({ size: 0, total: 0, offset: 0 });
  const inside = ref(false);
  const focused = ref(false);
  const recent = ref(false);
  const hot = ref<string | false>(false);
  const dragging = ref<string | false>(false);

  const tracks = computed(() => {
    if (!active()) return [];
    const list: ScrollTrack[] = [];
    const first = scrollTrack(main, horizontal());
    if (first) list.push(first);
    const second = both() && !horizontal() ? scrollTrack(cross, true) : null;
    if (second) list.push(second);
    return list;
  });
  const small = computed(() => main.size > 0 && main.size < SCROLL.small);
  const shown = computed(() => recent.value || dragging.value !== false || inside.value || focused.value);

  function measure() {
    const v = view.value;
    if (!v || (options.keepHidden && v.isConnected && v.checkVisibility?.() === false)) return;
    main.size = horizontal() ? v.clientWidth : v.clientHeight;
    main.total = horizontal() ? v.scrollWidth : v.scrollHeight;
    main.offset = horizontal() ? v.scrollLeft : v.scrollTop;
    cross.size = v.clientWidth;
    cross.total = v.scrollWidth;
    cross.offset = v.scrollLeft;
    options.measured?.();
  }

  let idle: ReturnType<typeof setTimeout> | undefined;
  let quiet = false;
  let touched = false;
  function flash() {
    recent.value = true;
    clearTimeout(idle);
    idle = setTimeout(() => (recent.value = false), SCROLL.idle);
  }
  // An instant programmatic jump (toTop, an edge settle, a restored position) does not show the indicator;
  // a smooth toTop shows it while it moves, like any other scroll.
  function onScroll() {
    measure();
    if (quiet) quiet = false;
    else flash();
  }
  function leave(event: PointerEvent) {
    inside.value = false;
    hot.value = false;
    if (event.pointerType !== "touch") flash();
  }
  function notePointer(event: PointerEvent) {
    touched = event.pointerType === "touch";
  }
  function focusIn(event: FocusEvent) {
    const target = event.target as Element;
    focused.value = !touched && target.matches(":focus-visible");
  }
  function focusOut() {
    if (focused.value) flash();
    focused.value = false;
  }

  function moveBy(track: ScrollTrack, by: number) {
    if (view.value) view.value[track.key] += by;
  }
  function page(event: PointerEvent, track: ScrollTrack) {
    if (event.button !== 0) return;
    const along = track.across ? event.offsetX : event.offsetY;
    moveBy(track, (along < track.position ? -1 : 1) * track.size * SCROLL.page);
  }
  function gutterWheel(event: WheelEvent, track: ScrollTrack) {
    const delta = track.across ? event.deltaX || event.deltaY : event.deltaY;
    if ((delta > 0 && track.offset < track.max) || (delta < 0 && track.offset > 0)) {
      event.preventDefault();
      moveBy(track, delta);
    }
  }

  // One pointer drags the thumb. Escape cancels and restores the start.
  let endDrag: ((commit: boolean) => void) | null = null;
  function startDrag(event: PointerEvent, track: ScrollTrack) {
    const v = view.value;
    if (event.button !== 0 || !v || endDrag) return;
    const node = event.currentTarget as HTMLElement;
    const id = event.pointerId;
    const origin = track.across ? event.clientX : event.clientY;
    const base = v[track.key];
    dragging.value = track.key;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id || !track.travel) return;
      v[track.key] = base + ((track.across ? e.clientX : e.clientY) - origin) * track.max / track.travel;
    };
    // A lost capture keeps the position; only Escape or a cancelled pointer restores it.
    const up = (e: PointerEvent) => { if (e.pointerId === id) endDrag?.(e.type !== "pointercancel"); };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      endDrag?.(false);
    };
    endDrag = (commit) => {
      endDrag = null;
      node.removeEventListener("pointermove", move);
      for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) node.removeEventListener(type, up);
      window.removeEventListener("keydown", key, true);
      if (node.hasPointerCapture?.(id)) node.releasePointerCapture(id);
      if (!commit) v[track.key] = base;
      dragging.value = false;
    };
    node.setPointerCapture?.(id);
    node.addEventListener("pointermove", move);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) node.addEventListener(type, up);
    window.addEventListener("keydown", key, true);
  }

  // Blink can latch a first wheel to a fractional end. When the area is at its
  // edge and neither it nor its ancestors moved after two paints, hand the delta
  // to the nearest ancestor that can still scroll (R06: never trap the page),
  // or to the document when no ancestor scrolls or contains the overscroll.
  function edgeWheel(event: WheelEvent) {
    const v = view.value;
    if (!v || !active() || horizontal() || !event.deltaY || event.ctrlKey || event.shiftKey || event.defaultPrevented) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (getComputedStyle(v).overscrollBehaviorY !== "auto") return;
    const dy = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? v.clientHeight : 1);
    const end = v.scrollHeight - v.clientHeight;
    const start = v.scrollTop;
    if (end < 1 || (dy > 0 ? start < end - SCROLL.edge : start > SCROLL.edge)) return;
    for (let el = event.target as Element | null; el && el !== v; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return;
    }
    const chain: [Element, number][] = [];
    let target: Element | undefined;
    let contained = false;
    const free = (el: Element) => (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 1);
    for (let el = v.parentElement; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (el.scrollHeight <= el.clientHeight + 1 || !/(auto|scroll)/.test(style.overflowY)) continue;
      chain.push([el, el.scrollTop]);
      if (!target && free(el)) target = el;
      if (style.overscrollBehaviorY !== "auto") {
        contained = true;
        break;
      }
    }
    const page = document.scrollingElement;
    if (!target && !contained && page && free(page)
      && ![document.documentElement, document.body].some((el) => /hidden|clip/.test(getComputedStyle(el).overflowY))) target = page;
    if (!target) return;
    const y = window.scrollY;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (v.isConnected && !event.defaultPrevented && window.scrollY === y && Math.abs(v.scrollTop - start) < 2
        && chain.every(([el, top]) => el.scrollTop === top)) target!.scrollTop += dy;
    }));
  }

  // Under load a swipe that starts just after a fling can latch to an area that
  // rests on its edge and move nothing, trapping the page (R06). When a finger
  // starts with the area on an edge and pushes past it, and after 24 px and three
  // moves neither the area nor its scrolling ancestor has moved, the rest of the
  // swipe scrolls the ancestor, with a short glide on release (none with reduced
  // motion). A chain that works natively moves the ancestor first, so the hand-on
  // never starts there, and it stops the moment the ancestor moves on its own.
  // It never runs for areas that contain their overscroll, targets whose
  // touch-action forbids panning on the area's axis, swipes that start on a
  // nested scroller (deliberately, even where the browser would chain), mostly
  // sideways swipes, swipes the app cancels (checked after the whole dispatch, so
  // listeners on document count too) or pages locked with overflow hidden. A move
  // from another touch target or a second finger ends the swipe, so a node
  // replaced mid-swipe never carries it into the next one.
  type Axis = "scrollTop" | "scrollLeft";
  interface Swipe {
    key: Axis; outer: Element; begin: TouchEvent; start: number; last: number; across: number; moves: number;
    area: number; outerAt: number; atStart: boolean; atEnd: boolean;
    handing: boolean; decided: boolean; expect: number; trail: [number, number][];
  }
  let swipe: Swipe | null = null;
  const extent = (el: Element, key: Axis) =>
    key === "scrollTop" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
  const coords = (event: TouchEvent, key: Axis) => {
    const touch = event.touches[0];
    if (!touch) return null;
    return key === "scrollTop" ? [touch.clientY, touch.clientX] : [touch.clientX, touch.clientY];
  };
  const overflowOf = (el: Element, key: Axis) => {
    const style = getComputedStyle(el);
    return key === "scrollTop" ? style.overflowY : style.overflowX;
  };
  const scrolls = (el: Element, key: Axis) => /(auto|scroll)/.test(overflowOf(el, key)) && extent(el, key) > 1;
  // The browser pans this axis from here only if every element up to the area allows it.
  function pans(el: Element, key: Axis) {
    const action = getComputedStyle(el).touchAction;
    return !action || /auto|manipulation/.test(action) || (key === "scrollTop" ? /pan-(y|up|down)/ : /pan-(x|left|right)/).test(action);
  }
  function claimed(target: EventTarget | null, v: HTMLElement, key: Axis) {
    for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
      if (!pans(el, key)) return true;
      if (el === v) return false;
      if (scrolls(el, "scrollTop") || scrolls(el, "scrollLeft")) return true;
    }
    return true;
  }
  function ancestor(v: HTMLElement, key: Axis): Element | null {
    for (let el = v.parentElement; el && el !== document.body; el = el.parentElement) {
      if (scrolls(el, key)) return el;
    }
    if ([document.documentElement, document.body].some((el) => /hidden|clip/.test(overflowOf(el, key)))) return null;
    return document.scrollingElement ?? document.documentElement;
  }
  const write = (el: Element, key: Axis, value: number) =>
    el.scrollTo(key === "scrollTop" ? { top: value, behavior: "instant" } : { left: value, behavior: "instant" });

  // Moves are read at window level, after every other listener on the path.
  function listen(on: boolean) {
    if (on) {
      window.addEventListener("touchmove", touchMove, { passive: true });
      window.addEventListener("touchend", touchEnd, { passive: true });
      window.addEventListener("touchcancel", touchCancel, { passive: true });
    } else {
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchCancel);
    }
  }
  function touchCancel() {
    if (swipe) listen(false);
    swipe = null;
  }
  function touchStart(event: TouchEvent) {
    const v = view.value;
    touchCancel();
    if (!v || !active() || event.touches.length !== 1) return;
    const key: Axis = horizontal() ? "scrollLeft" : "scrollTop";
    const end = extent(v, key);
    const at = v[key];
    if (end <= 1 || (end - at > SCROLL.edge && at > SCROLL.edge)) return;
    const style = getComputedStyle(v);
    if (/contain|none/.test(key === "scrollTop" ? style.overscrollBehaviorY : style.overscrollBehaviorX)) return;
    if (claimed(event.target, v, key)) return;
    const outer = ancestor(v, key);
    if (!outer) return;
    const [along, across] = coords(event, key)!;
    swipe = {
      key, outer, begin: event, start: along, last: along, across, moves: 0, area: at, outerAt: outer[key],
      atStart: at <= SCROLL.edge, atEnd: end - at <= SCROLL.edge,
      handing: false, decided: false, expect: 0, trail: [],
    };
    listen(true);
  }
  function touchMove(event: TouchEvent) {
    const s = swipe;
    const v = view.value;
    const point = s && coords(event, s.key);
    if (!s || !point || !v) return;
    if (s.begin.defaultPrevented || event.defaultPrevented || event.target !== s.begin.target || event.touches.length !== 1) {
      touchCancel();
      return;
    }
    const [y, x] = point;
    const { key, outer } = s;
    const now = performance.now();
    if (s.handing) {
      // The ancestor moved on its own: the native chain took over.
      if (Math.abs(outer[key] - s.expect) >= 2) {
        touchCancel();
        return;
      }
      write(outer, key, outer[key] + s.last - y);
      s.expect = outer[key];
      s.last = y;
      s.trail.push([now, y]);
      if (s.trail.length > 6) s.trail.shift();
      return;
    }
    s.last = y;
    s.moves++;
    if (s.decided || s.moves < SCROLL.handOnMoves || Math.abs(s.start - y) < SCROLL.handOn) return;
    s.decided = true;
    // A mostly sideways swipe belongs to the other axis.
    if (Math.abs(x - s.across) > Math.abs(s.start - y)) return;
    const forward = s.start > y;
    if (!(forward ? s.atEnd : s.atStart) || Math.abs(v[key] - s.area) > SCROLL.edge || Math.abs(outer[key] - s.outerAt) >= 0.5) return;
    const room = forward ? extent(outer, key) - outer[key] : outer[key];
    if (room < 1) return;
    s.handing = true;
    write(outer, key, outer[key] + s.start - y);
    s.expect = outer[key];
    s.trail = [[now, y]];
  }
  function touchEnd(event: TouchEvent) {
    const s = swipe;
    touchCancel();
    if (!s?.handing || s.trail.length < 2 || event.target !== s.begin.target) return;
    if (reduced()) return;
    const [[t0, y0], [t1, y1]] = [s.trail[0], s.trail[s.trail.length - 1]];
    const speed = (y0 - y1) / Math.max(16, t1 - t0);
    if (Math.abs(speed) > SCROLL.glideSpeed) {
      s.outer.scrollBy({ [s.key === "scrollTop" ? "top" : "left"]: speed * SCROLL.glide, behavior: "smooth" });
    }
  }

  // A fling can stop a pixel short of an edge; settle there so the next swipe reaches the page.
  function settle() {
    const v = view.value;
    if (!v) return;
    const key = horizontal() ? "scrollLeft" : "scrollTop";
    const max = horizontal() ? v.scrollWidth - v.clientWidth : v.scrollHeight - v.clientHeight;
    const at = v[key];
    const to = max - at > 0 && max - at < SCROLL.edge ? max : at > 0 && at < SCROLL.edge ? 0 : null;
    if (to !== null) {
      quiet = true;
      v[key] = to;
    }
  }

  function toTop(behavior: "instant" | "smooth" = "instant") {
    const v = view.value;
    if (!v) return;
    if (v.scrollTop) quiet = true;
    const reduce = reduced();
    v.scrollTo({ top: 0, behavior: behavior === "smooth" && !reduce ? "smooth" : "instant" });
  }

  let observer: ResizeObserver | undefined;
  let frame: number | undefined;
  function deferMeasure() {
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      measure();
    });
  }
  // Border boxes: the touch reserve changes the content's padding inside a
  // measure, which must not notify again and loop the observer.
  /** Re-measure when this element changes size. */
  function observe(el: Element) {
    observer?.observe(el, { box: "border-box" });
  }
  onMounted(() => {
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(options.deferResize ? deferMeasure : measure);
      for (const el of [view.value, ...(options.observe?.() ?? [])]) if (el) observer.observe(el, { box: "border-box" });
    }
    measure();
  });
  onBeforeUnmount(() => {
    observer?.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
    clearTimeout(idle);
    endDrag?.(true);
    touchCancel();
  });

  return {
    main, inside, hot, dragging, tracks, small, shown,
    measure, observe, onScroll, leave, notePointer, focusIn, focusOut,
    moveBy, page, gutterWheel, startDrag, edgeWheel, touchStart, settle, toTop,
    /** The next scroll event is a programmatic jump and does not show the indicator. */
    hush: (): void => {
      quiet = true;
    },
  };
}
