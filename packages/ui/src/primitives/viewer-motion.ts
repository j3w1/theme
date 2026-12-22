import { onBeforeUnmount, type Ref } from "vue";
import { useJ3Config } from "../config";
import { useDrag } from "./drag";

/**
 * Pan and zoom for the document viewers (ported from v1.38 viewer-motion.js; decisions 311 and 319).
 *
 * The viewer marks its parts: the frame that clips is `[data-j3-viewer-stage]`, the picture or sheet that carries the
 * transform is `[data-j3-viewer-media]`. In document mode the frame scrolls through a J3ScrollArea, so its viewport is
 * the visible box. Zoom is 1 = fit for images and 100 = 100 % for documents.
 */
export interface J3ViewerPoint {
  x: number;
  y: number;
}

/** Where a zoom is centred: any pointer, wheel or mouse event, or nothing for the middle of the frame. */
export type J3ViewerZoomPoint = Pick<MouseEvent, "clientX" | "clientY">;

export interface J3ViewerMotion {
  down: (event: PointerEvent) => void;
  wheel: (event: WheelEvent) => void;
  toggle: (event?: MouseEvent) => void;
  scale: (to: number, point?: J3ViewerZoomPoint) => void;
  reset: () => void;
  actual: () => number;
}

interface Sample extends J3ViewerPoint {
  t: number;
  pinch?: boolean;
}

/** Width of a document sheet at 100 %, in px (v1.38 .pdf-sheet). */
const SHEET_WIDTH = 520;
/** Release speed comes from this last stretch of movement, in ms. */
const INERTIA_WINDOW = 80;
/** A pointer that rested this long before release does not glide, in ms. */
const REST = 50;
/** Fastest glide, in px per ms. */
const MAX_SPEED = 0.55;

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));
const zero = (): J3ViewerPoint => ({ x: 0, y: 0 });

export function useViewerMotion(
  root: Readonly<Ref<HTMLElement | null>>,
  pan: Ref<J3ViewerPoint>,
  zoom: Ref<number>,
  rotation: Readonly<Ref<number>>,
  documentMode = false,
  step?: (direction: -1 | 1) => void,
): J3ViewerMotion {
  const capture = useDrag();
  const config = useJ3Config();
  const unit = documentMode ? 100 : 1;
  const points = new Map<number, Sample>();
  let frame = 0;
  let gesture = 0;
  let lastTap: (Sample & { used?: boolean }) | null = null;
  let original = { pan: zero(), zoom: unit };

  // While two pictures crossfade, the one that leaves stays in the DOM; it is never the one to measure.
  const media = () =>
    root.value?.querySelector<HTMLElement>('[data-j3-viewer-media]:not([class*="-leave-active"])') ?? null;
  const stage = () =>
    root.value?.querySelector<HTMLElement>(
      documentMode ? "[data-j3-viewer-stage] .j3-scroll-area-viewport" : "[data-j3-viewer-stage]",
    ) ?? null;

  const still = (): boolean =>
    config.value.motion === "reduce" ||
    Boolean(root.value?.closest('[data-j3-motion="reduce"]')) ||
    (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  function stop(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  /** Back to the middle, and any gesture still under way loses its effect. */
  function reset(): void {
    stop();
    gesture += 1;
    points.clear();
    pan.value = zero();
    lastTap = null;
  }
  onBeforeUnmount(reset);

  function limits(): J3ViewerPoint {
    const element = media();
    const view = stage();
    if (!element || !view) return zero();
    const factor = zoom.value / unit;
    const turned = rotation.value % 180 !== 0;
    const width = (turned ? element.offsetHeight : element.offsetWidth) * factor;
    const height = (turned ? element.offsetWidth : element.offsetHeight) * factor;
    return {
      x: Math.max(0, (width - view.clientWidth) / 2 + 12),
      y: Math.max(0, (height - view.clientHeight) / 2 + 12),
    };
  }

  /** Keep the edge in view. A soft bound lets a drag pull past it with growing resistance. */
  function bound(point: J3ViewerPoint, soft = false): J3ViewerPoint {
    const max = limits();
    const elastic = soft && !still();
    const axis = (value: number, limit: number) => {
      const inside = clamp(value, -limit, limit);
      const beyond = value - inside;
      return inside + (elastic ? beyond / (1 + Math.abs(beyond) / 38) : 0);
    };
    return { x: axis(point.x, max.x), y: axis(point.y, max.y) };
  }

  function settle(speed = zero()): void {
    stop();
    const from = pan.value;
    // Reduced motion drops the glide itself, not only its animation: the picture stays where it was let go.
    const glide = still() ? 0 : 80;
    const goal = bound({ x: from.x + speed.x * glide, y: from.y + speed.y * glide });
    if (still()) {
      pan.value = goal;
      return;
    }
    const start = performance.now();
    const tick = (now: number): void => {
      const eased = 1 - (1 - clamp((now - start) / 180, 0, 1)) ** 3;
      pan.value = { x: from.x + (goal.x - from.x) * eased, y: from.y + (goal.y - from.y) * eased };
      frame = eased < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }

  /** Zoom to a value, keeping what is under the point where it is. */
  function scale(to: number, point?: J3ViewerZoomPoint): void {
    if (!Number.isFinite(to)) return;
    stop();
    const before = zoom.value;
    const next = clamp(Math.round(to * 100) / 100, unit * 0.25, unit * 8);
    const view = stage();
    const element = media();
    if (view && element) {
      const frameBox = view.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      const x = point?.clientX ?? frameBox.left + frameBox.width / 2;
      const y = point?.clientY ?? frameBox.top + frameBox.height / 2;
      const change = 1 - next / before;
      pan.value = {
        x: pan.value.x + (x - box.left - box.width / 2) * change,
        y: pan.value.y + (y - box.top - box.height / 2) * change,
      };
    }
    zoom.value = next;
    pan.value = next === unit ? zero() : bound(pan.value);
  }

  /** The zoom that shows the picture or sheet at its own size. */
  function actual(): number {
    const element = media();
    if (!element?.offsetWidth) return unit;
    const native = documentMode ? SHEET_WIDTH : (element as HTMLImageElement).naturalWidth || element.offsetWidth;
    return (native / element.offsetWidth) * unit;
  }

  function toggle(event?: MouseEvent): void {
    if ((event?.target as Element | null | undefined)?.closest?.("button")) return;
    // A touch double tap already toggled; browsers may send a dblclick after it.
    if (event?.type === "dblclick" && lastTap && event.timeStamp - lastTap.t < 360) return;
    const native = actual();
    const atFit = Math.abs(zoom.value - unit) < 0.01;
    const nativeIsFit = Math.abs(native - unit) < 0.01;
    scale(atFit ? (nativeIsFit ? unit * 2 : native) : unit, event);
  }

  function wheel(event: WheelEvent): void {
    // A sideways swipe is not a zoom.
    if (!event.deltaY) return;
    // The page or the sheet keeps the wheel unless the reader is zooming.
    if (documentMode && !event.ctrlKey && !event.metaKey) return;
    if (!documentMode && !event.ctrlKey && zoom.value <= 1 && event.deltaY > 0) return;
    event.preventDefault();
    scale(Math.max(unit, zoom.value + unit * (event.deltaY < 0 ? 0.25 : -0.25)), event);
  }

  function pair() {
    const [a, b] = [...points.values()] as [Sample, Sample];
    return {
      span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      clientX: (a.x + b.x) / 2,
      clientY: (a.y + b.y) / 2,
    };
  }

  function down(event: PointerEvent): void {
    const target = event.target as Element | null;
    if (event.button !== 0 || target?.closest?.("button, input, a") || points.size >= 2) return;
    // Text on an unzoomed sheet stays selectable with the mouse.
    if (
      documentMode &&
      zoom.value === unit &&
      event.pointerType === "mouse" &&
      target?.closest?.("p, h4, strong, small")
    ) return;
    stop();
    const sample = (from: PointerEvent): Sample => ({ x: from.clientX, y: from.clientY, t: from.timeStamp });
    const first = sample(event);
    const samples = [first];
    const own = gesture;
    const start = pan.value;
    if (!points.size) original = { pan: start, zoom: zoom.value };
    points.set(event.pointerId, first);
    let pinched = points.size > 1;
    if (pinched) for (const point of points.values()) point.pinch = true;

    const move = (next: PointerEvent): void => {
      if (own !== gesture) return;
      const previous = points.get(next.pointerId);
      const now = sample(next);
      if (previous?.pinch) pinched = true;
      if (points.size === 2) {
        pinched = true;
        const old = pair();
        now.pinch = true;
        points.set(next.pointerId, now);
        const middle = pair();
        scale((zoom.value * middle.span) / old.span, middle);
        return;
      }
      if (pinched) now.pinch = true;
      points.set(next.pointerId, now);
      if (pinched || zoom.value <= unit) return;
      pan.value = bound({ x: start.x + now.x - first.x, y: start.y + now.y - first.y }, true);
      samples.push(now);
      while (samples.length > 1 && now.t - samples[0]!.t > INERTIA_WINDOW) samples.shift();
    };

    const commit = (last?: PointerEvent): void => {
      if (!last || own !== gesture || pinched || points.get(event.pointerId)?.pinch) return;
      const dx = last.clientX - first.x;
      const dy = last.clientY - first.y;
      if (Math.hypot(dx, dy) < 7 && event.pointerType === "touch") {
        const tap = lastTap;
        if (
          tap && !tap.used &&
          last.timeStamp - tap.t < 310 &&
          Math.hypot(tap.x - first.x, tap.y - first.y) < 24
        ) {
          toggle(last);
          lastTap = { ...sample(last), used: true };
        } else {
          lastTap = sample(last);
        }
        return;
      }
      if (zoom.value <= unit) {
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step?.(dx > 0 ? -1 : 1);
        return;
      }
      const tail = samples.at(-1)!;
      const base = samples.find((point) => last.timeStamp - point.t <= INERTIA_WINDOW) ?? tail;
      if (last.timeStamp - tail.t >= REST || tail.t <= base.t) {
        settle();
        return;
      }
      const elapsed = Math.max(12, tail.t - base.t);
      const vx = (tail.x - base.x) / elapsed;
      const vy = (tail.y - base.y) / elapsed;
      const factor = Math.min(1, MAX_SPEED / Math.max(0.001, Math.hypot(vx, vy)));
      settle({ x: vx * factor, y: vy * factor });
    };

    const captured = capture(event, {
      move,
      commit,
      restore: () => {
        if (own !== gesture) return;
        stop();
        zoom.value = original.zoom;
        pan.value = original.pan;
      },
      finish: (result) => {
        // A gesture reset() already dropped must not remove a later touch that reuses the id.
        if (own !== gesture) return;
        const lifted = pinched || points.get(event.pointerId)?.pinch;
        points.delete(event.pointerId);
        // The last finger of a pinch may leave a pull past the edge behind; bring it back.
        if (result === "lost" || (result === "commit" && lifted && !points.size)) settle();
      },
    });
    if (!captured) points.delete(event.pointerId);
  }

  return { down, wheel, toggle, scale, reset, actual };
}
