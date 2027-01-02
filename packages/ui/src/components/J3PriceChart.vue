<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch, type Ref, type VNode } from "vue";
import { useSelectable } from "../config";
import {
  DEFAULT_PRICE_CHART_RANGES,
  type J3PriceChartEvents,
  type J3PriceChartPoint,
  type J3PriceChartProps,
  type J3PriceChartSelectPoint,
} from "../metadata/markets";
import { changePill, freshnessLine, J3_PRIVACY_KEY, numberText, usePrivacyMode } from "../primitives/money";
import type { J3ChoiceValue } from "../primitives/options";
import type { J3SegmentedItem } from "../metadata/segmented";
import { vJ3Scroll } from "../scroll";
import J3Button from "./J3Button.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Money from "./J3Money.vue";
import J3Skeleton from "./J3Skeleton.vue";
import J3TimeRange from "./J3TimeRange.vue";

defineOptions({ name: "J3PriceChart", inheritAttrs: false });

export type {
  J3PriceChartEvents,
  J3PriceChartMode,
  J3PriceChartPoint,
  J3PriceChartPointObject,
  J3PriceChartProps,
  J3PriceChartSelectPayload,
  J3PriceChartSelectPoint,
  J3PriceChartSlots,
} from "../metadata/markets";

interface NormalizedAreaPoint {
  readonly label: string;
  readonly value: number;
}

interface NormalizedCandlePoint {
  readonly label: string;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  readonly source: J3PriceChartPoint;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function isSafeRootAttr(key: string): boolean {
  const lower = key.toLowerCase();
  switch (lower) {
    case "id":
    case "class":
    case "style":
    case "title":
    case "dir":
    case "lang":
    case "hidden":
    case "inert":
    case "part":
    case "slot":
    case "translate":
    case "role":
    case "tabindex":
      return true;
    default:
      if (lower.startsWith("data-")) {
        return (
          lower !== "data-j3-cmp" &&
          lower !== "data-j3-selectable" &&
          lower !== "data-j3-state" &&
          lower !== "data-state"
        );
      }
      if (lower.startsWith("aria-")) return lower !== "aria-busy";
      return /^on[A-Z]/.test(key) && key !== "onRetry" && key !== "onSelect" && !key.includes(":");
  }
}

/** Overflow-safe normalization of a value inside [min, max] into [0, 1]. */
function normalizeInRange(value: number, min: number, max: number): number {
  if (max === min) return 0;
  const span = max - min;
  if (Number.isFinite(span) && span > 0) return clamp((value - min) / span, 0, 1);
  const halfMin = min / 2;
  const halfSpan = max / 2 - halfMin;
  if (Number.isFinite(halfSpan) && halfSpan > 0) return clamp((value / 2 - halfMin) / halfSpan, 0, 1);
  return 0;
}

/** Overflow-safe midpoint between min and max. */
function midpoint(min: number, max: number): number {
  const sum = min + max;
  if (Number.isFinite(sum)) return sum / 2;
  return min / 2 + max / 2;
}

const props = withDefaults(defineProps<J3PriceChartProps>(), {
  title: undefined,
  mode: "area",
  currency: "USD",
  points: undefined,
  baseline: undefined,
  range: undefined,
  ranges: undefined,
  asOf: undefined,
  source: undefined,
  stale: false,
  height: 180,
  loading: false,
  error: undefined,
  selectable: undefined,
});

const emit = defineEmits<J3PriceChartEvents>();
const attrs = useAttrs();
const selectable = useSelectable("content", () => props.selectable);
const injectedPrivacy = inject<Ref<boolean> | null>(J3_PRIVACY_KEY, null) ?? inject<Ref<boolean> | null>("j3-privacy", null);
const { masked: sessionPrivacy } = usePrivacyMode();
const masked = computed(() => Boolean((injectedPrivacy ?? sessionPrivacy).value));
const hydrated = ref(false);
onMounted(() => { hydrated.value = true; });
// The server cannot know the session's privacy mode: base.css hides these parts until the page has taken over.
const privacyGuard = computed(() => ({
  class: { "j3-private-until-hydrated": !masked.value },
  "data-j3-hydrated": hydrated.value ? "1" : undefined,
}));
const uid = `pc-${useId()}`;

const showTable = ref(false);
const hoverIdx = ref(-1);
const dragging = ref(false);
const inspecting = ref(false);
const plotEl = ref<HTMLElement | null>(null);
const areaWidth = ref(520);
const candleWidth = ref(480);
// Keep the v1.38 spacing as a minimum until the SVG reports its monospace metrics.
const axisAdvance = ref(7);
const axisHeight = ref(0);
const axisDescent = ref(0);

// Pointer drag state scoped to this component instance.
let activeDragCleanup: (() => void) | null = null;
function stopActiveDrag(): void {
  if (activeDragCleanup) {
    const fn = activeDragCleanup;
    activeDragCleanup = null;
    fn();
  }
}

function startPointerDrag(
  e: PointerEvent,
  handlers: {
    move: (ev: PointerEvent) => void;
    commit?: (ev: PointerEvent) => void;
    restore: () => void;
    finish: () => void;
  },
): boolean {
  if (e.button !== 0 || activeDragCleanup) return false;
  const node = e.currentTarget as HTMLElement | null;
  if (!node) return false;
  const pid = e.pointerId;
  try {
    if (typeof node.setPointerCapture === "function") node.setPointerCapture(pid);
  } catch {
    // Ignore pointer capture errors in non-interactive or synthetic test environments.
  }

  let settled = false;
  const teardown = (ev: PointerEvent | null, reason?: "commit" | "cancel" | "lost") => {
    if (settled) return;
    if (ev && ev.pointerId !== pid) return;
    settled = true;
    activeDragCleanup = null;
    node.removeEventListener("pointermove", onMove);
    node.removeEventListener("pointerup", onUp);
    node.removeEventListener("pointercancel", onCancel);
    node.removeEventListener("lostpointercapture", onLost);
    if (typeof window !== "undefined") window.removeEventListener("keydown", onEsc, true);
    try {
      if (typeof node.hasPointerCapture === "function" && node.hasPointerCapture(pid)) {
        node.releasePointerCapture(pid);
      }
    } catch {
      // Ignore release errors when element is already detached.
    }
    const outcome = reason ?? (ev?.type === "pointerup" ? "commit" : ev?.type === "pointercancel" ? "cancel" : "lost");
    if (outcome === "commit" && ev) handlers.commit?.(ev);
    if (outcome === "cancel") handlers.restore();
    handlers.finish();
  };

  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId === pid) handlers.move(ev);
  };
  const onUp = (ev: PointerEvent) => teardown(ev, "commit");
  const onCancel = (ev: PointerEvent) => teardown(ev, "cancel");
  const onLost = (ev: PointerEvent) => teardown(ev, "lost");
  const onEsc = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    teardown(null, "cancel");
  };

  activeDragCleanup = () => teardown(null, "lost");
  node.addEventListener("pointermove", onMove);
  node.addEventListener("pointerup", onUp);
  node.addEventListener("pointercancel", onCancel);
  node.addEventListener("lostpointercapture", onLost);
  if (typeof window !== "undefined") window.addEventListener("keydown", onEsc, true);
  return true;
}

watch(
  [plotEl, masked],
  ([node], _, onCleanup) => {
    if (!node || typeof ResizeObserver === "undefined") return;
    // The slider can keep its width when the reader resizes text or a font loads.
    const tick = node.querySelector<SVGTextElement>("svg g > text");
    const title = node.closest(".j3-price-chart-plot")?.querySelector(".j3-price-chart-title, .j3-price-chart-toggle");
    const observer = new ResizeObserver((entries) => {
      for (const { target, contentRect: { width, height } } of entries) {
        if (!Number.isFinite(width) || width <= 0) continue;
        if (tick && (target === tick || target === title) && tick.textContent) {
          // SVGRect only guarantees x, y, width and height.
          const box = tick.getBBox();
          const length = Math.max(tick.getComputedTextLength(), box.width, target === tick ? width : 0);
          if (Number.isFinite(length) && length > 0) axisAdvance.value = Math.max(7, length / tick.textContent.length);
          const h = box.height || (target === tick ? height : 0);
          if (Number.isFinite(h) && h > 0) axisHeight.value = h;
          const descent = box.y + box.height - Number(tick.getAttribute("y"));
          if (Number.isFinite(descent)) axisDescent.value = Math.max(0, Math.ceil(descent));
        } else if (target === node) {
          if (props.mode === "candlestick") candleWidth.value = width;
          else areaWidth.value = Math.max(220, Math.round(width));
        }
      }
    });
    observer.observe(node);
    if (tick) observer.observe(tick);
    // A rem change also resizes the HTML heading, or the toggle without a title, even if the SVG box stays fixed.
    if (title) observer.observe(title);
    onCleanup(() => observer.disconnect());
  },
  { flush: "post" },
);

onBeforeUnmount(stopActiveDrag);

const normalizedCurrency = computed(() => String(props.currency || "USD").trim().toUpperCase() || "USD");

const areaPoints = computed<readonly NormalizedAreaPoint[]>(() => {
  const raw = props.points;
  if (!Array.isArray(raw)) return [];
  const out: NormalizedAreaPoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (!(i in raw) || raw[i] == null) continue;
    const pt = raw[i]!;
    if (typeof pt === "number") {
      if (Number.isFinite(pt)) {
        out.push({ label: `T${i + 1}`, value: pt });
      }
    } else if (typeof pt === "object") {
      const candidate =
        typeof pt.value === "number"
          ? pt.value
          : typeof pt.close === "number"
            ? pt.close
            : Number(pt.value);
      if (Number.isFinite(candidate)) {
        out.push({ label: pt.label ? String(pt.label) : `T${i + 1}`, value: candidate });
      }
    }
  }
  return out;
});

const candlePoints = computed<readonly NormalizedCandlePoint[]>(() => {
  const raw = props.points;
  if (!Array.isArray(raw)) return [];
  const out: NormalizedCandlePoint[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (!(i in raw) || raw[i] == null) continue;
    const pt = raw[i]!;
    if (typeof pt === "number") {
      if (Number.isFinite(pt)) {
        out.push({ label: String(i + 1), open: pt, high: pt, low: pt, close: pt, source: pt });
      }
      continue;
    }
    if (typeof pt !== "object") continue;
    const fallback = typeof pt.value === "number" && Number.isFinite(pt.value) ? pt.value : undefined;
    const open = typeof pt.open === "number" && Number.isFinite(pt.open) ? pt.open : fallback;
    const close = typeof pt.close === "number" && Number.isFinite(pt.close) ? pt.close : fallback;
    if (open === undefined || close === undefined) continue;
    const highCand = typeof pt.high === "number" && Number.isFinite(pt.high) ? pt.high : Math.max(open, close);
    const lowCand = typeof pt.low === "number" && Number.isFinite(pt.low) ? pt.low : Math.min(open, close);
    const high = Math.max(highCand, open, close, lowCand);
    const low = Math.min(lowCand, open, close, highCand);
    out.push({
      label: pt.label ? String(pt.label) : String(i + 1),
      open,
      high,
      low,
      close,
      source: pt,
    });
  }
  return out;
});

const isCandlestick = computed(() => props.mode === "candlestick");

// Use the v1.38 spacing before mount. Afterwards the same layout pass can
// measure a candidate on demand, including a date skipped on the previous pass.
type Measure = (text: string) => number;
const labelMetrics = shallowRef({ widths: Object.create(null) as Record<string, number>, height: 0, descent: 0 });
const dateDescent = computed(() => Math.max(axisDescent.value, labelMetrics.value.descent));
const dateHeight = computed(() => Math.max(axisHeight.value, labelMetrics.value.height));
function labelWidth(text: string): number {
  return labelMetrics.value.widths[text] ?? text.length * axisAdvance.value;
}

function priceAxis(values: number[], digits: number, width: number, measure: Measure) {
  // Both plots spend 18 units on edge insets and the gap to the numbers.
  // Keep at least a third for data, shortening only the visual ticks.
  const budget = Math.floor(width * 2 / 3) - 18;
  // A proportional fallback can make punctuation narrower than the tabular digits.
  const cell = Math.max(7, measure("0123456789") / 10);
  const fit = (labels: string[]) => {
    let size = 0;
    for (const text of labels) size = Math.max(size, text.length * cell, measure(text));
    return size <= budget ? { labels, size: Math.ceil(size) } : null;
  };
  const full = fit(values.map((value) => numberText(value, digits)));
  if (full) return full;
  const trimmed = fit(values.map((value) => numberText(value)));
  if (trimmed) return trimmed;
  for (const maximumSignificantDigits of [4, 3]) {
    const compact = fit(values.map((value) =>
      value.toLocaleString("en-US", { notation: "compact", maximumSignificantDigits }).replace(/^-/, "−")));
    if (compact) return compact;
  }
  const scientific = fit(values.map((value) => value.toExponential(0).replace("+", "").replaceAll("-", "−")));
  return scientific ?? { labels: values.map(() => ""), size: 0 };
}

watch(
  [plotEl, () => isCandlestick.value ? candlePoints.value : areaPoints.value, masked, axisAdvance, axisHeight,
    candleWidth, areaWidth, () => props.baseline],
  ([node, points], _, onCleanup) => {
    const tick = node?.querySelector<SVGTextElement>("svg g > text");
    if (!tick || !node || points.length < 2) return;
    const measure = () => {
      const probe = tick.cloneNode(false) as SVGTextElement;
      probe.setAttribute("visibility", "hidden");
      probe.setAttribute("y", "0");
      tick.after(probe);
      const widths: Record<string, number> = Object.create(null);
      let height = 0;
      let descent = 0;
      const widthOf = (text: string) => {
        if (widths[text] !== undefined) return widths[text];
        probe.textContent = text;
        const box = probe.getBBox();
        const width = Math.max(box.width, probe.getComputedTextLength());
        if (Number.isFinite(box.height)) height = Math.max(height, box.height);
        if (Number.isFinite(box.y + box.height)) descent = Math.max(descent, Math.ceil(box.y + box.height));
        widths[text] = Number.isFinite(width) && width > 0 ? width : text.length * axisAdvance.value;
        return widths[text];
      };
      try {
        const geometry = isCandlestick.value ? candleGeometry.value : areaGeometry.value;
        geometry?.layout(widthOf);
      } finally {
        probe.remove();
      }
      labelMetrics.value = { widths, height, descent };
    };
    measure();
    const fonts = node.ownerDocument.fonts;
    fonts?.addEventListener("loadingdone", measure);
    onCleanup(() => fonts?.removeEventListener("loadingdone", measure));
  },
  { flush: "post" },
);

const resolvedRanges = computed<readonly J3SegmentedItem[]>(() => {
  if (props.ranges === undefined) return DEFAULT_PRICE_CHART_RANGES;
  if (!Array.isArray(props.ranges)) return DEFAULT_PRICE_CHART_RANGES;
  const out: J3SegmentedItem[] = [];
  for (let i = 0; i < props.ranges.length; i++) {
    if (i in props.ranges && props.ranges[i] != null) {
      out.push(props.ranges[i]!);
    }
  }
  return out;
});

function resetInspection(): void {
  stopActiveDrag();
  hoverIdx.value = -1;
  dragging.value = false;
  inspecting.value = false;
}

// A plot can mount and disappear within one render batch. Release its capture immediately.
watch(plotEl, (_, previous) => {
  if (previous) resetInspection();
}, { flush: "sync" });

// Title identifies the instrument even when its feed reuses the same points buffer.
watch(
  [() => props.title, () => props.mode, () => props.currency, () => props.range, () => props.points],
  resetInspection,
);

const areaGeometry = computed(() => {
  const pts = areaPoints.value;
  if (pts.length < 2) return null;
  const base =
    typeof props.baseline === "number" && Number.isFinite(props.baseline) ? props.baseline : pts[0]!.value;
  let min = base;
  let max = base;
  for (let i = 0; i < pts.length; i++) {
    const v = pts[i]!.value;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const W = areaWidth.value;
  const rawHeight = typeof props.height === "number" && Number.isFinite(props.height) ? props.height : 180;
  const H = Math.max(120, Math.min(2000, rawHeight || 180));
  const padL = 6;
  const tickValues = max === min ? [max] : [max, midpoint(min, max), min];
  const layout = (measure: Measure) => {
    const prices = masked.value
      ? { labels: tickValues.map(() => "••••"), size: Math.ceil(measure("••••")) }
      : priceAxis(tickValues, 2, W, measure);
    const padR = 12 + prices.size;
    const plotW = W - padL - padR;
    // Prefer the latest date when both dates and the gap cannot fit.
    const firstWidth = measure(pts[0]!.label);
    const lastWidth = measure(pts[pts.length - 1]!.label);
    const showLast = lastWidth <= plotW;
    const showFirst = firstWidth + (showLast ? lastWidth + 4 : 0) <= plotW;
    return { padR, plotW, showFirst, showLast, labels: prices.labels };
  };
  const { padR, plotW, showFirst, showLast, labels } = layout(labelWidth);
  const padT = Math.max(14, axisHeight.value - axisDescent.value - 2);
  const padB = Math.max(22, dateHeight.value + dateDescent.value);
  const plotH = Math.max(1, H - padT - padB);
  const xAt = (i: number) => +(padL + (i / (pts.length - 1)) * plotW).toFixed(1);
  const yAt = (v: number) => +(padT + (1 - normalizeInRange(v, min, max)) * plotH).toFixed(1);
  const baseY = yAt(base);
  const coords: Array<readonly [number, number]> = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    coords[i] = [xAt(i), yAt(pts[i]!.value)];
  }
  const lineParts: string[] = new Array(coords.length);
  for (let i = 0; i < coords.length; i++) {
    const c = coords[i]!;
    lineParts[i] = `${i === 0 ? "M" : " L"}${c[0]} ${c[1]}`;
  }
  const lineD = lineParts.join("");
  const lastCoord = coords[coords.length - 1]!;
  const firstCoord = coords[0]!;
  const areaD = `${lineD} L${lastCoord[0]} ${padT + plotH} L${firstCoord[0]} ${padT + plotH} Z`;
  const splitPct = clamp(((baseY - padT) / plotH) * 100, 0, 100);
  const ticks = tickValues.map((value, i) => ({ value, y: yAt(value), text: labels[i] }));
  return {
    layout,
    pts,
    base,
    min,
    max,
    W,
    H,
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    showFirst,
    showLast,
    baseY,
    coords,
    lineD,
    areaD,
    splitPct,
    ticks,
  };
});

const areaActiveIdx = computed(() => {
  const g = areaGeometry.value;
  if (!g) return 0;
  return hoverIdx.value >= 0 ? Math.min(g.pts.length - 1, hoverIdx.value) : g.pts.length - 1;
});

const areaActive = computed(() => {
  const g = areaGeometry.value;
  if (!g) return null;
  const idx = areaActiveIdx.value;
  const pt = g.pts[idx]!;
  const coord = g.coords[idx]!;
  const delta = pt.value - g.base;
  const safeDelta = Number.isFinite(delta) ? delta : 0;
  const deltaPct = g.base !== 0 && Number.isFinite(safeDelta / Math.abs(g.base))
    ? (safeDelta / Math.abs(g.base)) * 100
    : 0;
  const isUp = safeDelta >= 0;
  return {
    idx,
    pt,
    coord,
    delta: safeDelta,
    deltaPct,
    isUp,
    pill: masked.value ? null : changePill({ pct: deltaPct, amount: safeDelta, currency: normalizedCurrency.value }),
  };
});

const candleGeometry = computed(() => {
  const pts = candlePoints.value;
  if (pts.length < 2) return null;
  let low = pts[0]!.low;
  let high = pts[0]!.high;
  let maxLabelLen = 1;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (p.low < low) low = p.low;
    if (p.high > high) high = p.high;
    if (p.label.length > maxLabelLen) maxLabelLen = p.label.length;
  }
  if (high <= low) high = low + 0.0001;
  const W = Math.max(160, Math.floor(candleWidth.value));
  const pixel = Math.max(1, W / candleWidth.value);
  const rawHeight = typeof props.height === "number" && Number.isFinite(props.height) ? props.height : 184;
  const H = Math.max(144, Math.min(2000, rawHeight || 184));
  const right = W - 8;
  const top = Math.max(12, axisHeight.value - axisDescent.value - 3);
  const values = [low, midpoint(low, high), high];
  const layout = (measure: Measure) => {
    const prices = priceAxis(values, 4, W, measure);
    const left = 10 + prices.size;
    const step = (right - left) / pts.length;
    const xAt = (i: number) => left + step * (i + 0.5);
    const skip = Math.max(1, Math.ceil((maxLabelLen * axisAdvance.value + 12) / step));
    const xLabels: Array<{ x: number; text: string }> = [];
    let nextLeft = 4;
    for (let i = 0; i < pts.length;) {
      const text = pts[i]!.label;
      const half = measure(text) / 2;
      const x = clamp(xAt(i), half + 4, W - 4 - half);
      if (half * 2 <= W - 8 && x - half >= nextLeft) {
        xLabels.push({ x, text });
        nextLeft = x + half + 4;
        i += skip;
      } else {
        // The stride is only a preference. Try the next date if this one cannot fit.
        i++;
      }
    }
    return { left, step, xAt, xLabels, labels: prices.labels };
  };
  const { left, step, xAt, xLabels, labels } = layout(labelWidth);
  // A clamped date can extend under the price column. Clear the price baseline
  // offset (+4) and leave the same four-unit gap as between adjacent dates.
  const first = xLabels[0];
  const underPrices = first && first.x - labelWidth(first.text) / 2 < left - 8;
  const clearance = underPrices ? Math.max(6, dateDescent.value) + 8 : dateDescent.value;
  const bottom = Math.max(top + 1, H - Math.max(28, dateHeight.value + clearance));
  const yAt = (v: number) => bottom - normalizeInRange(v, low, high) * (bottom - top);
  const gridTicks = values.map((value, i) => ({ y: yAt(value), label: labels[i] }));
  const bodyW = Math.max(pixel, Math.min(26, step * 0.55));
  const candles = pts.map((p, i) => {
    const cx = xAt(i);
    const yOpen = yAt(p.open);
    const yClose = yAt(p.close);
    const yHigh = yAt(p.high);
    const yLow = yAt(p.low);
    const up = p.close >= p.open;
    return {
      cx,
      yHigh,
      yLow,
      rectX: cx - bodyW / 2,
      rectY: Math.min(yOpen, yClose),
      rectW: bodyW,
      rectH: Math.max(pixel, Math.abs(yClose - yOpen)),
      rx: Math.min(3, bodyW / 3),
      up,
    };
  });
  return { pts, W, H, left, right, top, bottom, step, xAt, gridTicks, layout, xLabels, candles };
});

const candleActiveIdx = computed(() => {
  const g = candleGeometry.value;
  if (!g) return 0;
  return hoverIdx.value >= 0 ? clamp(hoverIdx.value, 0, g.pts.length - 1) : 0;
});

function candleDescribe(idx: number): string {
  const g = candleGeometry.value;
  if (!g || !g.pts[idx]) return "";
  const p = g.pts[idx]!;
  if (masked.value) return `${p.label} · Open •••• · High •••• · Low •••• · Close ••••`;
  return `${p.label} · Open ${numberText(p.open, 4)} · High ${numberText(p.high, 4)} · Low ${numberText(p.low, 4)} · Close ${numberText(p.close, 4)}`;
}

const areaSliderValueText = computed(() => {
  const a = areaActive.value;
  if (!a) return "";
  return a.pt.label + (masked.value ? "" : `, ${numberText(a.pt.value, 2)} ${normalizedCurrency.value}`);
});

const freshText = computed(() => freshnessLine(props.stale, props.asOf, props.source));
// The slider and the table need a name even when the app gives no title.
const chartName = computed(() => props.title || "Price chart");

function updateAreaFromClientX(el: HTMLElement | null, clientX: number): void {
  const g = areaGeometry.value;
  if (!g || !el) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const rel = ((clientX - r.left) / r.width) * g.W;
  const t = clamp((rel - g.padL) / g.plotW, 0, 1);
  const idx = Math.round(t * (g.pts.length - 1));
  hoverIdx.value = idx;
  const pt = g.pts[idx];
  if (pt) emit("select", { label: pt.label, value: pt.value } satisfies J3PriceChartSelectPoint);
}

function updateCandleFromClientX(el: HTMLElement | null, clientX: number): void {
  const g = candleGeometry.value;
  if (!g || !el) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const x = ((clientX - r.left) / r.width) * g.W;
  hoverIdx.value = clamp(Math.floor((x - g.left) / g.step), 0, g.pts.length - 1);
}

function onAreaKeydown(e: KeyboardEvent): void {
  const g = areaGeometry.value;
  if (!g) return;
  const count = g.pts.length;
  const current = areaActiveIdx.value;
  let next: number | null = null;
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + count) % count;
  else if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % count;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = count - 1;
  if (next === null) return;
  e.preventDefault();
  e.stopPropagation();
  hoverIdx.value = next;
  const pt = g.pts[next];
  if (pt) emit("select", { label: pt.label, value: pt.value });
}

function onAreaPointerdown(e: PointerEvent): void {
  e.preventDefault();
  const before = hoverIdx.value;
  const target = e.currentTarget as HTMLElement | null;
  if (
    !startPointerDrag(e, {
      move: (ev) => updateAreaFromClientX(target, ev.clientX),
      restore: () => {
        hoverIdx.value = before;
      },
      finish: () => {
        dragging.value = false;
        inspecting.value = true;
      },
    })
  ) {
    return;
  }
  dragging.value = true;
  updateAreaFromClientX(target, e.clientX);
}

function onAreaPointermove(e: PointerEvent): void {
  if (!dragging.value && !e.buttons) {
    updateAreaFromClientX(e.currentTarget as HTMLElement | null, e.clientX);
  }
}

function onAreaPointerenter(): void {
  inspecting.value = false;
}

function onAreaPointerleave(): void {
  if (!dragging.value && !inspecting.value) hoverIdx.value = -1;
}

function onAreaBlur(): void {
  hoverIdx.value = -1;
}

function onCandleKeydown(e: KeyboardEvent): void {
  const g = candleGeometry.value;
  if (!g) return;
  const count = g.pts.length;
  const current = candleActiveIdx.value;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    emit("select", g.pts[current]!.source);
    return;
  }
  let next: number | null = null;
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + count) % count;
  else if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % count;
  else if (e.key === "Home") next = 0;
  else if (e.key === "End") next = count - 1;
  if (next === null) return;
  e.preventDefault();
  e.stopPropagation();
  hoverIdx.value = next;
}

function onCandlePointerdown(e: PointerEvent): void {
  const before = hoverIdx.value;
  const target = e.currentTarget as HTMLElement | null;
  if (
    !startPointerDrag(e, {
      move: (ev) => updateCandleFromClientX(target, ev.clientX),
      commit: (ev) => {
        updateCandleFromClientX(target, ev.clientX);
        const g = candleGeometry.value;
        if (g && hoverIdx.value >= 0 && hoverIdx.value < g.pts.length) {
          emit("select", g.pts[hoverIdx.value]!.source);
        }
      },
      restore: () => {
        hoverIdx.value = before;
      },
      finish: () => {
        dragging.value = false;
      },
    })
  ) {
    return;
  }
  dragging.value = true;
  updateCandleFromClientX(target, e.clientX);
}

function onCandlePointermove(e: PointerEvent): void {
  if (!dragging.value && !e.buttons) {
    updateCandleFromClientX(e.currentTarget as HTMLElement | null, e.clientX);
  }
}

function onCandlePointerleave(e: PointerEvent): void {
  // A finger always leaves when it lifts: the tapped candle stays shown until focus moves on.
  if (!dragging.value && e.pointerType !== "touch") hoverIdx.value = -1;
}

function onCandleFocus(): void {
  if (hoverIdx.value < 0) hoverIdx.value = 0;
}

function onCandleBlur(): void {
  hoverIdx.value = -1;
}

function onRangeUpdate(value: J3ChoiceValue): void {
  emit("update:range", value);
}

function getRootAttrs(baseClass: unknown, internal?: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (!isSafeRootAttr(k)) continue;
    const lower = k.toLowerCase();
    if (internal && Object.hasOwn(internal, lower)) continue;
    out[/^on[A-Z]/.test(k) ? k : lower] = v;
  }
  out.class = out.class ? [baseClass, out.class] : baseClass;
  if (internal) {
    for (const [k, v] of Object.entries(internal)) {
      out[k] = v;
    }
  }
  out["data-j3-cmp"] = "J3PriceChart";
  out["data-j3-selectable"] = String(selectable.value);
  return out;
}

const RenderNode = (p: { node: VNode | null }) => p.node;
</script>

<template>
  <section
    v-if="loading"
    v-bind="getRootAttrs('j3-price-chart j3-price-chart--loading', { 'aria-busy': 'true' })"
  >
    <J3Skeleton :lines="3" label="Loading" :selectable="selectable" />
  </section>
  <section
    v-else-if="error"
    v-bind="getRootAttrs('j3-price-chart j3-price-chart--error')"
  >
    <J3ErrorState
      title="Chart unavailable"
      :message="error"
      retry
      :selectable="selectable"
      @retry="emit('retry')"
    />
  </section>
  <section
    v-else-if="isCandlestick ? !candleGeometry : !areaGeometry"
    v-bind="getRootAttrs('j3-price-chart j3-price-chart--empty')"
  >
    <div class="j3-fin-empty">
      <div class="j3-empty-hairline" aria-hidden="true" />
      <strong class="j3-fin-empty-zero">0</strong>
      <span class="j3-fin-empty-title">No price history</span>
      <small class="j3-fin-empty-cap">Quotes appear once trading data loads.</small>
    </div>
  </section>
  <section
    v-else-if="isCandlestick && candleGeometry"
    v-bind="getRootAttrs(['j3-price-chart', 'j3-price-chart--candlestick', { 'j3-price-chart--stale': stale }])"
  >
    <div class="j3-price-chart-plot">
      <div class="j3-price-chart-top">
        <strong v-if="title" class="j3-price-chart-title">{{ title }}</strong>
        <J3Button
          class="j3-price-chart-toggle"
          variant="tertiary"
          :selectable="false"
          :aria-pressed="showTable"
          @click="showTable = !showTable"
        >{{ showTable ? "View as chart" : "View as table" }}</J3Button>
      </div>
      <div
        v-if="showTable"
        v-j3-scroll
        class="j3-price-chart-table-wrap"
        role="region"
        :aria-label="chartName"
      >
        <table class="j3-price-chart-table">
          <caption class="j3-price-chart-sr">{{ chartName }}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col" class="j3-price-chart-num">Open</th>
              <th scope="col" class="j3-price-chart-num">High</th>
              <th scope="col" class="j3-price-chart-num">Low</th>
              <th scope="col" class="j3-price-chart-num">Close</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(pt, idx) in candleGeometry.pts" :key="`${pt.label}-${idx}`">
              <td>{{ pt.label }}</td>
              <td class="j3-price-chart-num">{{ masked ? "••••" : numberText(pt.open, 4) }}</td>
              <td class="j3-price-chart-num">{{ masked ? "••••" : numberText(pt.high, 4) }}</td>
              <td class="j3-price-chart-num">{{ masked ? "••••" : numberText(pt.low, 4) }}</td>
              <td class="j3-price-chart-num">{{ masked ? "••••" : numberText(pt.close, 4) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <template v-else>
        <div class="j3-price-chart-key">
          <span><i class="j3-price-chart-key-dot j3-price-chart-key-dot--in" aria-hidden="true" />Higher close</span>
          <span><i class="j3-price-chart-key-dot j3-price-chart-key-dot--out" aria-hidden="true" />Lower close</span>
        </div>
        <div
          ref="plotEl"
          class="j3-price-chart-body j3-price-chart-slider"
          v-bind="privacyGuard"
          role="slider"
          tabindex="0"
          :aria-label="chartName"
          :aria-valuemin="1"
          :aria-valuemax="candleGeometry.pts.length"
          :aria-valuenow="candleActiveIdx + 1"
          :aria-valuetext="candleDescribe(candleActiveIdx)"
          @focus="onCandleFocus"
          @blur="onCandleBlur"
          @keydown="onCandleKeydown"
          @pointerdown="onCandlePointerdown"
          @pointermove="onCandlePointermove"
          @pointerleave="onCandlePointerleave"
        >
          <small v-if="masked" class="j3-price-chart-hidden">Amounts hidden</small>
          <svg
            v-else
            class="j3-price-chart-candle-svg"
            :viewBox="`0 0 ${candleGeometry.W} ${candleGeometry.H}`"
            aria-hidden="true"
          >
            <g v-for="(tick, idx) in candleGeometry.gridTicks" :key="`g-${idx}`">
              <line
                :x1="candleGeometry.left"
                :x2="candleGeometry.right"
                :y1="tick.y"
                :y2="tick.y"
                class="j3-price-chart-candle-grid"
              />
              <text :x="candleGeometry.left - 8" :y="tick.y + 4" text-anchor="end" class="j3-price-chart-axis-txt">
                {{ tick.label }}
              </text>
            </g>
            <text
              v-for="(xl, idx) in candleGeometry.xLabels"
              :key="`x-${idx}`"
              :x="xl.x"
              :y="candleGeometry.H - Math.max(6, dateDescent)"
              text-anchor="middle"
              class="j3-price-chart-axis-txt"
            >{{ xl.text }}</text>
            <g v-for="(c, idx) in candleGeometry.candles" :key="`c-${idx}`">
              <line
                :x1="c.cx"
                :x2="c.cx"
                :y1="c.yHigh"
                :y2="c.yLow"
                :class="['j3-price-chart-wick', c.up ? 'j3-price-chart-wick--in' : 'j3-price-chart-wick--out']"
              />
              <rect
                :x="c.rectX"
                :y="c.rectY"
                :width="c.rectW"
                :height="c.rectH"
                :rx="c.rx"
                :class="['j3-price-chart-candle', c.up ? 'j3-price-chart-candle--in' : 'j3-price-chart-candle--out']"
              />
            </g>
            <line
              v-if="hoverIdx >= 0"
              :x1="candleGeometry.xAt(candleActiveIdx)"
              :x2="candleGeometry.xAt(candleActiveIdx)"
              :y1="candleGeometry.top"
              :y2="candleGeometry.bottom"
              class="j3-price-chart-candle-cross"
            />
          </svg>
          <output v-if="hoverIdx >= 0" class="j3-price-chart-tip" role="tooltip">
            {{ candleDescribe(candleActiveIdx) }}
          </output>
        </div>
      </template>
    </div>
    <small v-if="freshText" :class="['j3-price-chart-fresh', { 'j3-price-chart-fresh--stale': stale }]">{{ freshText }}</small>
  </section>
  <section
    v-else-if="areaGeometry && areaActive"
    v-bind="getRootAttrs(['j3-price-chart', { 'j3-price-chart--stale': stale }])"
  >
    <div class="j3-price-chart-plot">
      <div class="j3-price-chart-top">
        <strong v-if="title" class="j3-price-chart-title">{{ title }}</strong>
        <J3Button
          class="j3-price-chart-toggle"
          variant="tertiary"
          :selectable="false"
          :aria-pressed="showTable"
          @click="showTable = !showTable"
        >{{ showTable ? "View as chart" : "View as table" }}</J3Button>
      </div>
      <div
        v-if="showTable"
        v-j3-scroll
        class="j3-price-chart-table-wrap"
        role="region"
        :aria-label="chartName"
      >
        <table class="j3-price-chart-table">
          <caption class="j3-price-chart-sr">{{ chartName }}</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col" class="j3-price-chart-num">{{ normalizedCurrency }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(pt, idx) in areaGeometry.pts" :key="`${pt.label}-${idx}`">
              <td>{{ pt.label }}</td>
              <td class="j3-price-chart-num">{{ masked ? "••••" : numberText(pt.value) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="j3-price-chart-body">
        <div class="j3-price-chart-head">
          <div class="j3-price-chart-title-block">
            <div class="j3-price-chart-live" v-bind="privacyGuard">
              <J3Money
                :amount="areaActive.pt.value"
                :currency="normalizedCurrency"
                size="card"
                kind="balance"
                code
                :selectable="selectable"
              />
              <RenderNode v-if="areaActive.pill" :node="areaActive.pill" />
            </div>
          </div>
          <div class="j3-price-chart-meta">
            <span v-if="freshText" :class="['j3-price-chart-fresh', { 'j3-price-chart-fresh--stale': stale }]">{{ freshText }}</span>
            <span :class="['j3-price-chart-hover-time', { 'j3-price-chart-hover-time--active': hoverIdx >= 0 }]">{{ areaActive.pt.label }}</span>
          </div>
        </div>
        <div
          ref="plotEl"
          class="j3-price-chart-canvas j3-price-chart-slider"
          v-bind="privacyGuard"
          tabindex="0"
          role="slider"
          :aria-label="chartName"
          :aria-valuemin="1"
          :aria-valuemax="areaGeometry.pts.length"
          :aria-valuenow="areaActive.idx + 1"
          :aria-valuetext="areaSliderValueText"
          @keydown="onAreaKeydown"
          @blur="onAreaBlur"
          @pointerdown="onAreaPointerdown"
          @pointermove="onAreaPointermove"
          @pointerenter="onAreaPointerenter"
          @pointerleave="onAreaPointerleave"
        >
          <svg
            :viewBox="`0 0 ${areaGeometry.W} ${areaGeometry.H}`"
            class="j3-price-chart-svg"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                :id="`${uid}-stroke`"
                x1="0"
                :y1="String(areaGeometry.padT)"
                x2="0"
                :y2="String(areaGeometry.padT + areaGeometry.plotH)"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="var(--color-v5-money-in)" />
                <stop :offset="`${areaGeometry.splitPct.toFixed(2)}%`" stop-color="var(--color-v5-money-in)" />
                <stop :offset="`${areaGeometry.splitPct.toFixed(2)}%`" stop-color="var(--color-v5-money-out)" />
                <stop offset="100%" stop-color="var(--color-v5-money-out)" />
              </linearGradient>
              <linearGradient
                :id="`${uid}-area-up`"
                x1="0"
                :y1="String(areaGeometry.padT)"
                x2="0"
                :y2="String(areaGeometry.padT + areaGeometry.plotH)"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="var(--color-v5-money-in)" stop-opacity="0.22" />
                <stop :offset="`${areaGeometry.splitPct.toFixed(2)}%`" stop-color="var(--color-v5-money-in)" stop-opacity="0.02" />
                <stop offset="100%" stop-color="var(--color-v5-money-out)" stop-opacity="0" />
              </linearGradient>
              <linearGradient
                :id="`${uid}-area-dn`"
                x1="0"
                :y1="String(areaGeometry.padT)"
                x2="0"
                :y2="String(areaGeometry.padT + areaGeometry.plotH)"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="var(--color-v5-money-out)" stop-opacity="0" />
                <stop :offset="`${areaGeometry.splitPct.toFixed(2)}%`" stop-color="var(--color-v5-money-out)" stop-opacity="0.04" />
                <stop offset="100%" stop-color="var(--color-v5-money-out)" stop-opacity="0.22" />
              </linearGradient>
            </defs>
            <g v-for="(tick, idx) in areaGeometry.ticks" :key="`t-${idx}`">
              <line
                :x1="areaGeometry.padL"
                :y1="tick.y"
                :x2="areaGeometry.W - areaGeometry.padR"
                :y2="tick.y"
                class="j3-price-chart-gridline"
              />
              <text
                :x="areaGeometry.W - areaGeometry.padR + 8"
                :y="tick.y + 3"
                class="j3-price-chart-axis-txt"
              >{{ masked ? "••••" : tick.text }}</text>
            </g>
            <line
              :x1="areaGeometry.padL"
              :y1="areaGeometry.baseY"
              :x2="areaGeometry.W - areaGeometry.padR"
              :y2="areaGeometry.baseY"
              class="j3-price-chart-baseline"
            />
            <path
              :d="areaGeometry.areaD"
              :fill="`url(#${uid}-${areaActive.isUp ? 'area-up' : 'area-dn'})`"
              class="j3-price-chart-area"
            />
            <path
              :d="areaGeometry.lineD"
              fill="none"
              :stroke="`url(#${uid}-stroke)`"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="j3-price-chart-line"
            />
            <g v-if="hoverIdx >= 0" class="j3-price-chart-crosshair">
              <line
                :x1="areaActive.coord[0]"
                :y1="areaGeometry.padT"
                :x2="areaActive.coord[0]"
                :y2="areaGeometry.padT + areaGeometry.plotH"
                class="j3-price-chart-cross-v"
              />
              <line
                :x1="areaGeometry.padL"
                :y1="areaActive.coord[1]"
                :x2="areaGeometry.W - areaGeometry.padR"
                :y2="areaActive.coord[1]"
                class="j3-price-chart-cross-h"
              />
              <circle
                :cx="areaActive.coord[0]"
                :cy="areaActive.coord[1]"
                r="4"
                :class="['j3-price-chart-dot', areaActive.isUp ? 'j3-price-chart-dot--in' : 'j3-price-chart-dot--out']"
              />
            </g>
            <g v-else class="j3-price-chart-end">
              <circle
                :cx="areaGeometry.coords[areaGeometry.coords.length - 1]![0]"
                :cy="areaGeometry.coords[areaGeometry.coords.length - 1]![1]"
                r="3.5"
                :class="['j3-price-chart-dot', areaActive.isUp ? 'j3-price-chart-dot--in' : 'j3-price-chart-dot--out']"
              />
            </g>
            <text
              v-if="areaGeometry.showFirst"
              :x="areaGeometry.padL"
              :y="areaGeometry.H - Math.max(4, dateDescent)"
              class="j3-price-chart-axis-txt"
            >
              {{ areaGeometry.pts[0]!.label }}
            </text>
            <text
              v-if="areaGeometry.showLast"
              :x="areaGeometry.W - areaGeometry.padR"
              :y="areaGeometry.H - Math.max(4, dateDescent)"
              class="j3-price-chart-axis-txt"
              text-anchor="end"
            >{{ areaGeometry.pts[areaGeometry.pts.length - 1]!.label }}</text>
          </svg>
        </div>
      </div>
    </div>
    <J3TimeRange
      v-if="resolvedRanges.length"
      :model-value="range"
      :options="resolvedRanges"
      :selectable="selectable"
      @update:model-value="onRangeUpdate"
    />
  </section>
</template>
