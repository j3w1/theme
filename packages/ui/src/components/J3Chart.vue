<script lang="ts">
import {
  cloneVNode,
  computed,
  defineComponent,
  h,
  inject,
  onMounted,
  onUnmounted,
  ref,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
  type VNodeChild,
  withDirectives,
} from "vue";
import { useSelectable, type J3Selectable } from "../config";
import J3Button from "./J3Button.vue";
import J3EmptyState from "./J3EmptyState.vue";
import J3ErrorState from "./J3ErrorState.vue";
import J3Skeleton from "./J3Skeleton.vue";
import { useHeldFocus } from "../primitives/held-focus";
import { vJ3Scroll } from "../scroll";
import { moneyFill, numberText } from "../primitives/money";
import {
  AXIS_CHAR_WIDTH_RATIO,
  BADGE_STROKE_WIDTH,
  EXTRA_CHART_TYPES,
  MIN_POSITIVE_WEIGHT,
  SPARKLINE_HOST_KEY,
  SPECIAL_CHART_TYPES,
  badgeBoxHeight,
  badgeBoxWidth,
  bounded,
  computeCoreExtents,
  domainLerp,
  domainRatio,
  drawSpecialSeries,
  estimateTextEmWidth,
  finiteNumber,
  finiteValue,
  formatCssFlexGrow,
  formatScaledTick,
  isGroupedBarChart,
  isItemObject,
  isValueObject,
  itemLabel,
  itemMissing,
  navigation,
  colorsRepeat,
  groupedBarColorsRepeat,
  normalizeFlexWeights,
  normalizePlotData,
  numeric,
  paintSeries,
  press,
  renderExtraChart,
  renderLegendSwatch,
  resolveChartColor,
  resolveSeriesColor,
  roundTick,
  sanitizeSvgDimension,
  seriesMoneyFill,
  seriesName,
  seriesPatternId,
  seriesPatternNodes,
  seriesValues,
  svgRect,
  svgText,
  truncateTextToEmWidth,
  useDrag,
  withUnit,
  type NormalizedPlotData,
  type PlotLegendEntry,
} from "../primitives/charts";
import {
  CHART_SERIES_PALETTE,
  type J3ChartItem,
  type J3ChartSeries,
  type J3ChartSlots,
  type J3ChartType,
  type J3ChartValueEntry,
  type J3ChartValuesMode,
} from "../metadata/charts";

export type {
  J3ChartColorRole,
  J3ChartDetailSlotProps,
  J3ChartEvents,
  J3ChartItem,
  J3ChartItemObject,
  J3ChartProps,
  J3ChartSeries,
  J3ChartSlots,
  J3ChartType,
  J3ChartValueEntry,
  J3ChartValueObject,
  J3ChartValuesMode,
} from "../metadata/charts";

const LINE_TYPES: readonly J3ChartType[] = ["line", "area", "forecast", "sparkline", "scatter"];

let objectIds: WeakMap<object, number> | undefined;
let nextObjectId = 1;

function objectIdentity(obj: object): number {
  const map = (objectIds ??= new WeakMap<object, number>());
  let id = map.get(obj);
  if (id === undefined) {
    id = nextObjectId++;
    map.set(obj, id);
  }
  return id;
}

function appendExactValue(parts: string[], value: unknown, seen: Set<object>): void {
  if (value === null) {
    parts.push("null");
    return;
  }
  if (value === undefined) {
    parts.push("undef");
    return;
  }
  const kind = typeof value;
  if (kind === "number") {
    if (Number.isNaN(value)) parts.push("N:NaN");
    else if (Object.is(value, -0)) parts.push("N:-0");
    else parts.push(`N:${String(value)}`);
    return;
  }
  if (kind === "string") {
    const s = value as string;
    parts.push(`S:${s.length}:${s}`);
    return;
  }
  if (kind === "boolean") {
    parts.push(value ? "B:1" : "B:0");
    return;
  }
  if (kind === "object") {
    const obj = value as object;
    const id = objectIdentity(obj);
    if (seen.has(obj)) {
      parts.push(`C:${id}`);
      return;
    }
    seen.add(obj);
    if (Array.isArray(obj)) {
      parts.push(`A:${id}:${obj.length}[`);
      for (let i = 0; i < obj.length; i++) {
        appendExactValue(parts, obj[i], seen);
      }
      parts.push("]");
    } else {
      const rec = obj as Record<string, unknown>;
      const keys = Object.keys(rec);
      parts.push(`O:${id}:${keys.length}{`);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i]!;
        parts.push(`K:${k.length}:${k}=`);
        appendExactValue(parts, rec[k], seen);
      }
      parts.push("}");
    }
    seen.delete(obj);
    return;
  }
  parts.push(`X:${kind}`);
}

/** Lossless, order- and identity-sensitive reactive snapshot so ANY plotted input mutation cancels active drags. */
function exactPlottedSnapshot(value: unknown): string {
  const parts: string[] = [];
  appendExactValue(parts, value, new Set<object>());
  return parts.join("\x1f");
}

const RESIZE_EPSILON = 0.01;
const CSS_LAYOUT_EPSILON = 1e-4;
const CAPTION_REM_RATIO = 0.687500125;
const DEFAULT_BADGE_FONT_PX = 11;

interface LiveBoxMetrics {
  bcrWidth: number | null;
  bcrHeight: number | null;
  contentWidth: number | null;
  contentHeight: number | null;
  cssWidth: number | null;
  cssHeight: number | null;
  cssContentWidth: number | null;
  cssContentHeight: number | null;
  clientContentWidth: number | null;
  clientContentHeight: number | null;
  trimX: number;
  trimY: number;
  contentReliable: boolean;
}

interface DragStartSnapshot {
  live: LiveBoxMetrics;
  pressContentWidth: number | null;
  pressContentHeight: number | null;
  pressBorderInline: number | null;
  pressBorderBlock: number | null;
}

function parseComputedPx(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.endsWith("px")) return null;
  const n = Number(trimmed.slice(0, -2));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function firstObserverBox(
  box: ResizeObserverEntry["contentBoxSize"] | ResizeObserverEntry["borderBoxSize"] | undefined,
): { inlineSize: number; blockSize: number } | null {
  if (!box) return null;
  const item = Array.isArray(box) ? box[0] : (box as unknown as { inlineSize?: number; blockSize?: number });
  if (
    item &&
    typeof item.inlineSize === "number" &&
    Number.isFinite(item.inlineSize) &&
    typeof item.blockSize === "number" &&
    Number.isFinite(item.blockSize)
  ) {
    return { inlineSize: item.inlineSize, blockSize: item.blockSize };
  }
  return null;
}

function extractObservedDimensions(
  entry: ResizeObserverEntry | undefined,
  el: Element,
): {
  contentW: number | null;
  contentH: number | null;
  borderInline: number | null;
  borderBlock: number | null;
} {
  const contentBox = firstObserverBox(entry?.contentBoxSize);
  const borderBox = firstObserverBox(entry?.borderBoxSize);
  const measuredW = entry?.contentRect?.width ?? contentBox?.inlineSize ?? measureBoxSize(el, "width");
  const measuredH = entry?.contentRect?.height ?? contentBox?.blockSize ?? measureBoxSize(el, "height");
  return {
    contentW: typeof measuredW === "number" && Number.isFinite(measuredW) ? measuredW : null,
    contentH: typeof measuredH === "number" && Number.isFinite(measuredH) ? measuredH : null,
    borderInline: borderBox ? borderBox.inlineSize : null,
    borderBlock: borderBox ? borderBox.blockSize : null,
  };
}

function parseTransformScale(cs: CSSStyleDeclaration): [number, number] {
  let sx = 1;
  let sy = 1;
  const scaleProp = cs.scale;
  if (scaleProp && scaleProp !== "none") {
    const nums = scaleProp.trim().split(/\s+/).map(Number);
    if (nums.length >= 1 && Number.isFinite(nums[0]) && Math.abs(nums[0]!) > 0) {
      const x = Math.abs(nums[0]!);
      sx *= x;
      sy *= nums.length >= 2 && Number.isFinite(nums[1]) && Math.abs(nums[1]!) > 0 ? Math.abs(nums[1]!) : x;
    }
  }
  const t = cs.transform;
  if (t && t !== "none") {
    const m3d = t.match(/^matrix3d\(\s*([^)]+)\)/);
    if (m3d) {
      const v = m3d[1]!.split(",").map(Number);
      if (v.length === 16 && v.every(Number.isFinite)) {
        const mx = Math.hypot(v[0]!, v[1]!, v[2]!);
        const my = Math.hypot(v[4]!, v[5]!, v[6]!);
        if (mx > 0) sx *= mx;
        if (my > 0) sy *= my;
        return [sx, sy];
      }
    }
    const m2d = t.match(/^matrix\(\s*([^)]+)\)/);
    if (m2d) {
      const v = m2d[1]!.split(",").map(Number);
      if (v.length === 6 && v.every(Number.isFinite)) {
        const mx = Math.hypot(v[0]!, v[1]!);
        const my = Math.hypot(v[2]!, v[3]!);
        if (mx > 0) sx *= mx;
        if (my > 0) sy *= my;
        return [sx, sy];
      }
    }
    const fnRe = /\b(scale3d|scaleX|scaleY|scale)\(\s*([^)]+)\)/g;
    let match: RegExpExecArray | null;
    while ((match = fnRe.exec(t)) !== null) {
      const fn = match[1];
      const nums = match[2]!.split(",").map((s) => parseFloat(s.trim()));
      if (fn === "scaleX" && Number.isFinite(nums[0]) && Math.abs(nums[0]!) > 0) {
        sx *= Math.abs(nums[0]!);
      } else if (fn === "scaleY" && Number.isFinite(nums[0]) && Math.abs(nums[0]!) > 0) {
        sy *= Math.abs(nums[0]!);
      } else if ((fn === "scale" || fn === "scale3d") && Number.isFinite(nums[0]) && Math.abs(nums[0]!) > 0) {
        const x = Math.abs(nums[0]!);
        sx *= x;
        const y = nums.length >= 2 && Number.isFinite(nums[1]) && Math.abs(nums[1]!) > 0 ? Math.abs(nums[1]!) : x;
        sy *= y;
      }
    }
  }
  return [sx, sy];
}

function readTransformScale(el: Element): [number, number] {
  if (typeof getComputedStyle !== "function") return [1, 1];
  let sx = 1;
  let sy = 1;
  let cur: Element | null = el;
  while (cur) {
    const [cx, cy] = parseTransformScale(getComputedStyle(cur));
    sx *= cx;
    sy *= cy;
    const parent: Element | null = cur.parentElement;
    if (parent) {
      cur = parent;
    } else {
      const rootNode: Node | undefined = cur.getRootNode?.();
      cur = rootNode && "host" in rootNode ? ((rootNode as ShadowRoot).host ?? null) : null;
    }
  }
  return [sx, sy];
}

function measureLiveBox(el: Element | null): LiveBoxMetrics | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const hasPositiveRect =
    Number.isFinite(rect.width) && Number.isFinite(rect.height) && rect.width > 0 && rect.height > 0;
  let padX = 0;
  let padY = 0;
  let borderX = 0;
  let borderY = 0;
  let cssWidth: number | null = null;
  let cssHeight: number | null = null;
  let borderBoxSizing = false;
  if (typeof getComputedStyle === "function") {
    const cs = getComputedStyle(el);
    padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    borderX = (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    cssWidth = parseComputedPx(cs.width);
    cssHeight = parseComputedPx(cs.height);
    borderBoxSizing = cs.boxSizing === "border-box";
  }
  if (!hasPositiveRect && (cssWidth === null || cssHeight === null)) {
    return null;
  }
  const trimX = padX + borderX;
  const trimY = padY + borderY;
  const cssContentWidth = cssWidth !== null ? (borderBoxSizing ? cssWidth - trimX : cssWidth) : null;
  const cssContentHeight = cssHeight !== null ? (borderBoxSizing ? cssHeight - trimY : cssHeight) : null;
  const [scaleX, scaleY] = hasPositiveRect ? readTransformScale(el) : [1, 1];
  const contentWidth = hasPositiveRect ? rect.width / scaleX - trimX : null;
  const contentHeight = hasPositiveRect ? rect.height / scaleY - trimY : null;
  const clientContentWidth = Number.isFinite(el.clientWidth) && el.clientWidth > 0 ? el.clientWidth - padX : null;
  const clientContentHeight = Number.isFinite(el.clientHeight) && el.clientHeight > 0 ? el.clientHeight - padY : null;
  const widthMismatch =
    contentWidth !== null && clientContentWidth !== null && Math.abs(contentWidth - clientContentWidth) > 1.5;
  const heightMismatch =
    contentHeight !== null && clientContentHeight !== null && Math.abs(contentHeight - clientContentHeight) > 1.5;
  return {
    bcrWidth: hasPositiveRect ? rect.width : null,
    bcrHeight: hasPositiveRect ? rect.height : null,
    contentWidth,
    contentHeight,
    cssWidth,
    cssHeight,
    cssContentWidth,
    cssContentHeight,
    clientContentWidth,
    clientContentHeight,
    trimX,
    trimY,
    contentReliable: hasPositiveRect && !widthMismatch && !heightMismatch,
  };
}

function hasLiveBoxChanged(cur: LiveBoxMetrics | null, start: LiveBoxMetrics): boolean {
  if (!cur) return true;
  if (
    Math.abs(cur.trimX - start.trimX) > CSS_LAYOUT_EPSILON ||
    Math.abs(cur.trimY - start.trimY) > CSS_LAYOUT_EPSILON
  ) {
    return true;
  }
  if (
    (cur.cssWidth === null) !== (start.cssWidth === null) ||
    (cur.cssHeight === null) !== (start.cssHeight === null)
  ) {
    return true;
  }
  if (
    (cur.cssWidth !== null && start.cssWidth !== null && Math.abs(cur.cssWidth - start.cssWidth) > CSS_LAYOUT_EPSILON) ||
    (cur.cssHeight !== null &&
      start.cssHeight !== null &&
      Math.abs(cur.cssHeight - start.cssHeight) > CSS_LAYOUT_EPSILON) ||
    (cur.cssContentWidth !== null &&
      start.cssContentWidth !== null &&
      Math.abs(cur.cssContentWidth - start.cssContentWidth) > CSS_LAYOUT_EPSILON) ||
    (cur.cssContentHeight !== null &&
      start.cssContentHeight !== null &&
      Math.abs(cur.cssContentHeight - start.cssContentHeight) > CSS_LAYOUT_EPSILON)
  ) {
    return true;
  }
  if (
    (cur.bcrWidth !== null && start.bcrWidth !== null && Math.abs(cur.bcrWidth - start.bcrWidth) > RESIZE_EPSILON) ||
    (cur.bcrHeight !== null && start.bcrHeight !== null && Math.abs(cur.bcrHeight - start.bcrHeight) > RESIZE_EPSILON) ||
    (cur.contentWidth !== null &&
      start.contentWidth !== null &&
      Math.abs(cur.contentWidth - start.contentWidth) > RESIZE_EPSILON) ||
    (cur.contentHeight !== null &&
      start.contentHeight !== null &&
      Math.abs(cur.contentHeight - start.contentHeight) > RESIZE_EPSILON)
  ) {
    return true;
  }
  if (
    cur.clientContentWidth !== null &&
    start.clientContentWidth !== null &&
    Math.abs(cur.clientContentWidth - start.clientContentWidth) > RESIZE_EPSILON
  ) {
    return true;
  }
  if (
    cur.clientContentHeight !== null &&
    start.clientContentHeight !== null &&
    Math.abs(cur.clientContentHeight - start.clientContentHeight) > RESIZE_EPSILON
  ) {
    return true;
  }
  return false;
}

function captureDragStartSnapshot(
  el: Element | null,
  wasObserved: boolean,
  observedW: number | null,
  observedH: number | null,
  observedBox: LiveBoxMetrics | null,
  observedBorderInline: number | null,
  observedBorderBlock: number | null,
): DragStartSnapshot | null {
  const live = measureLiveBox(el);
  if (!live) return null;
  if (
    wasObserved &&
    observedW !== null &&
    observedH !== null &&
    observedBox !== null &&
    !hasLiveBoxChanged(live, observedBox)
  ) {
    return {
      live,
      pressContentWidth: observedW,
      pressContentHeight: observedH,
      pressBorderInline: observedBorderInline,
      pressBorderBlock: observedBorderBlock,
    };
  }
  return {
    live,
    pressContentWidth: live.cssContentWidth ?? (live.contentReliable ? live.contentWidth : null),
    pressContentHeight: live.cssContentHeight ?? (live.contentReliable ? live.contentHeight : null),
    pressBorderInline: null,
    pressBorderBlock: null,
  };
}

function hasObservedSizeChanged(
  curLiveBox: LiveBoxMetrics | null,
  nextW: number | null,
  nextH: number | null,
  nextBorderInline: number | null,
  nextBorderBlock: number | null,
  prevW: number | null,
  prevH: number | null,
  prevBorderInline: number | null,
  prevBorderBlock: number | null,
  wasObserved: boolean,
  dragStarts: Map<number, DragStartSnapshot> | undefined,
): boolean {
  if (dragStarts && dragStarts.size > 0) {
    for (const dragStart of dragStarts.values()) {
      if (hasLiveBoxChanged(curLiveBox, dragStart.live)) return true;
      if (
        dragStart.pressContentWidth !== null &&
        nextW !== null &&
        Math.abs(nextW - dragStart.pressContentWidth) > CSS_LAYOUT_EPSILON
      ) {
        return true;
      }
      if (
        dragStart.pressContentHeight !== null &&
        nextH !== null &&
        Math.abs(nextH - dragStart.pressContentHeight) > CSS_LAYOUT_EPSILON
      ) {
        return true;
      }
      if (
        dragStart.pressBorderInline !== null &&
        nextBorderInline !== null &&
        Math.abs(nextBorderInline - dragStart.pressBorderInline) > CSS_LAYOUT_EPSILON
      ) {
        return true;
      }
      if (
        dragStart.pressBorderBlock !== null &&
        nextBorderBlock !== null &&
        Math.abs(nextBorderBlock - dragStart.pressBorderBlock) > CSS_LAYOUT_EPSILON
      ) {
        return true;
      }
    }
    return false;
  }
  if (!wasObserved) return false;
  const widthChanged = nextW !== null && prevW !== null && Math.abs(nextW - prevW) > CSS_LAYOUT_EPSILON;
  const heightChanged = nextH !== null && prevH !== null && Math.abs(nextH - prevH) > CSS_LAYOUT_EPSILON;
  const borderInlineChanged =
    nextBorderInline !== null &&
    prevBorderInline !== null &&
    Math.abs(nextBorderInline - prevBorderInline) > CSS_LAYOUT_EPSILON;
  const borderBlockChanged =
    nextBorderBlock !== null &&
    prevBorderBlock !== null &&
    Math.abs(nextBorderBlock - prevBorderBlock) > CSS_LAYOUT_EPSILON;
  return widthChanged || heightChanged || borderInlineChanged || borderBlockChanged;
}

function readBadgeFontPx(host?: Element | null): number {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") {
    return DEFAULT_BADGE_FONT_PX;
  }
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const rootScaled =
    Number.isFinite(rootSize) && rootSize > 0 ? rootSize * CAPTION_REM_RATIO : DEFAULT_BADGE_FONT_PX;
  let measured = rootScaled;
  const badge = host?.querySelector?.(".j3-plot-series-badge, .j3-plot-svg text") ?? null;
  if (badge) {
    const badgeSize = parseFloat(getComputedStyle(badge).fontSize);
    if (Number.isFinite(badgeSize) && badgeSize > measured) {
      measured = badgeSize;
    }
  }
  return Math.abs(measured - DEFAULT_BADGE_FONT_PX) < 0.05 ? DEFAULT_BADGE_FONT_PX : measured;
}

function measureBoxSize(el: Element | null, axis: "width" | "height"): number | null {
  if (!el) return null;
  const clientSize = axis === "width" ? el.clientWidth : el.clientHeight;
  if (Number.isFinite(clientSize) && clientSize > 0) {
    if (typeof getComputedStyle === "function") {
      const cs = getComputedStyle(el);
      const padding =
        axis === "width"
          ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
          : (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      const content = clientSize - padding;
      if (Number.isFinite(content) && content > 0) return content;
    }
    return clientSize;
  }
  if (el.namespaceURI !== "http://www.w3.org/2000/svg") return null;
  const rect = el.getBoundingClientRect();
  const raw = axis === "width" ? rect.width : rect.height;
  if (!Number.isFinite(raw) || raw <= 0) return null;
  if (typeof getComputedStyle === "function") {
    const cs = getComputedStyle(el);
    const trim =
      axis === "width"
        ? (parseFloat(cs.paddingLeft) || 0) +
          (parseFloat(cs.paddingRight) || 0) +
          (parseFloat(cs.borderLeftWidth) || 0) +
          (parseFloat(cs.borderRightWidth) || 0)
        : (parseFloat(cs.paddingTop) || 0) +
          (parseFloat(cs.paddingBottom) || 0) +
          (parseFloat(cs.borderTopWidth) || 0) +
          (parseFloat(cs.borderBottomWidth) || 0);
    const content = raw - trim;
    if (Number.isFinite(content) && content > 0) return content;
  }
  return raw;
}

interface ClickSuppressor {
  begin: (pointerId: number) => void;
  suppress: (pointerId: number) => void;
  release: (pointerId: number) => void;
  consume: (e: MouseEvent) => boolean;
  clear: () => void;
}

/** Cancelled pointers often never click, so only the most recent suppressed ids are kept. */
const MAX_SUPPRESSED_POINTERS = 32;

/** Per-pointer click suppression (setup-local) so one pointer's click never spends another pointer's suppression. */
function createClickSuppressor(): ClickSuppressor {
  // Suppressed pointer id -> whether it may still swallow one ID-less click that no release explains.
  let suppressed: Map<number, boolean> | undefined;
  // Last pointer released on the surface whose click has not arrived: an ID-less click belongs to it.
  let released: number | undefined;

  return {
    begin(pointerId: number): void {
      suppressed?.delete(pointerId);
      if (released === pointerId) released = undefined;
    },
    suppress(pointerId: number): void {
      if (suppressed?.has(pointerId)) return;
      (suppressed ??= new Map()).set(pointerId, true);
      if (suppressed.size > MAX_SUPPRESSED_POINTERS) suppressed.delete(suppressed.keys().next().value!);
    },
    release(pointerId: number): void {
      released = pointerId;
    },
    consume(e: MouseEvent): boolean {
      const rawPid = (e as Partial<PointerEvent>).pointerId;
      const hasId = typeof rawPid === "number" && Number.isFinite(rawPid);
      if (hasId && rawPid < 0) return false;
      const pid = hasId ? rawPid : released;
      if (pid !== undefined) {
        if (released === pid) released = undefined;
        if (suppressed?.delete(pid)) return true;
        // An ID-less click may trail a release of a pointer the chart never tracked, so it can still belong to a suppressed one.
        if (hasId) return false;
      }
      for (const [id, available] of suppressed ?? []) {
        if (!available) continue;
        // Keep the id: its pointer may still be held, and its own click must stay suppressed.
        suppressed!.set(id, false);
        return true;
      }
      return false;
    },
    clear(): void {
      suppressed?.clear();
      released = undefined;
    },
  };
}

export default /* @__PURE__ */ defineComponent({
  name: "J3Chart",
  inheritAttrs: false,
  props: {
    items: { type: Array as PropType<readonly J3ChartItem[]>, default: undefined },
    label: { type: String, default: undefined },
    type: { type: String as PropType<J3ChartType>, default: "line" },
    max: { type: Number, default: undefined },
    forecastFrom: { type: Number, default: undefined },
    unit: { type: String, default: undefined },
    height: { type: Number, default: undefined },
    compact: { type: Boolean, default: false },
    grouped: { type: Boolean, default: false },
    series: { type: Array as PropType<readonly J3ChartSeries[]>, default: undefined },
    values: { type: String as PropType<J3ChartValuesMode>, default: undefined },
    showValues: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    comparison: { type: Array as PropType<readonly J3ChartItem[]>, default: undefined },
    axis: { type: Boolean, default: false },
    track: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    error: { type: String, default: undefined },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    select: (_item: J3ChartItem, _index: number, _seriesIndex: number) => true,
    retry: () => true,
  },
  slots: Object as SlotsType<J3ChartSlots>,
  setup(props, { attrs, emit, slots }) {
    const isSparklineHost = inject(SPARKLINE_HOST_KEY, false);
    const selectable = useSelectable("content", () => props.selectable);

    const badgeFontPx = ref(DEFAULT_BADGE_FONT_PX);
    let rootFontObserver: MutationObserver | undefined;

    function syncBadgeFontPx(): void {
      const next = readBadgeFontPx(plotHost.value ?? coreRoot.value);
      if (Math.abs(next - badgeFontPx.value) > 0.05) {
        badgeFontPx.value = next;
      }
    }

    // CoreChart state (v1.38 chart.js)
    const coreDrag = useDrag();
    const coreDragging = ref(false);
    const coreInspecting = ref(false);
    const coreClick = createClickSuppressor();
    const cursor = ref(-1);
    const patternId = useId();
    const coreRoot = ref<HTMLElement | null>(null);
    const coreWidth = ref(560);
    let rawCoreWidth: number | null = null;
    let rawCoreHeight: number | null = null;
    let rawCoreBorderInline: number | null = null;
    let rawCoreBorderBlock: number | null = null;
    let lastCoreObservedBox: LiveBoxMetrics | null = null;
    let hasInitialCoreResizeObservation = false;
    let coreDragStartBoxes: Map<number, DragStartSnapshot> | undefined;
    let coreObserver: ResizeObserver | undefined;

    watch(
      coreRoot,
      (el) => {
        coreObserver?.disconnect();
        coreObserver = undefined;
        rawCoreWidth = null;
        rawCoreHeight = null;
        rawCoreBorderInline = null;
        rawCoreBorderBlock = null;
        lastCoreObservedBox = null;
        hasInitialCoreResizeObservation = false;
        if (!el) return;
        const initW = measureBoxSize(el, "width");
        if (initW !== null) coreWidth.value = Math.round(initW);
        syncBadgeFontPx();
        if (typeof ResizeObserver === "undefined") return;
        coreObserver = new ResizeObserver(([entry]) => {
          const { contentW: nextW, contentH: nextH, borderInline: nextBI, borderBlock: nextBB } =
            extractObservedDimensions(entry, el);
          const prevW = rawCoreWidth;
          const prevH = rawCoreHeight;
          const prevBI = rawCoreBorderInline;
          const prevBB = rawCoreBorderBlock;
          const wasObserved = hasInitialCoreResizeObservation;
          const curLiveBox = measureLiveBox(el);
          rawCoreWidth = nextW;
          rawCoreHeight = nextH;
          rawCoreBorderInline = nextBI;
          rawCoreBorderBlock = nextBB;
          lastCoreObservedBox = curLiveBox;
          hasInitialCoreResizeObservation = true;
          if (nextW !== null && nextW > 0) {
            coreWidth.value = Math.round(nextW);
          }
          syncBadgeFontPx();
          if (!coreDrag.isActive()) return;
          if (
            hasObservedSizeChanged(
              curLiveBox,
              nextW,
              nextH,
              nextBI,
              nextBB,
              prevW,
              prevH,
              prevBI,
              prevBB,
              wasObserved,
              coreDragStartBoxes,
            ) &&
            coreDrag.cancel()
          ) {
            coreDragStartBoxes?.clear();
            coreDragging.value = false;
            coreInspecting.value = false;
            cursor.value = -1;
          }
        });
        coreObserver.observe(el);
      },
      { flush: "post" },
    );

    // usePlot state (v1.38 plot.js)
    const tableView = ref(false);
    const plotActive = ref(-1);
    const plotWidth = ref<number | null>(null);
    let rawPlotWidth: number | null = null;
    let rawPlotHeight: number | null = null;
    let rawPlotBorderInline: number | null = null;
    let rawPlotBorderBlock: number | null = null;
    let lastPlotObservedBox: LiveBoxMetrics | null = null;
    let hasInitialPlotResizeObservation = false;
    let plotDragStartBoxes: Map<number, DragStartSnapshot> | undefined;
    const plotHost = ref<HTMLElement | null>(null);
    let plotObserver: ResizeObserver | undefined;
    const plotDrag = useDrag();
    let plotTracking = false;
    const plotClick = createClickSuppressor();

    watch(
      plotHost,
      (el) => {
        plotObserver?.disconnect();
        plotObserver = undefined;
        rawPlotWidth = null;
        rawPlotHeight = null;
        rawPlotBorderInline = null;
        rawPlotBorderBlock = null;
        lastPlotObservedBox = null;
        hasInitialPlotResizeObservation = false;
        if (!el) return;
        const initW = measureBoxSize(el, "width");
        if (initW !== null) {
          plotWidth.value = Math.max(120, Math.floor(initW));
        }
        syncBadgeFontPx();
        if (typeof ResizeObserver === "undefined") return;
        plotObserver = new ResizeObserver(([entry]) => {
          const { contentW: nextW, contentH: nextH, borderInline: nextBI, borderBlock: nextBB } =
            extractObservedDimensions(entry, el);
          const prevW = rawPlotWidth;
          const prevH = rawPlotHeight;
          const prevBI = rawPlotBorderInline;
          const prevBB = rawPlotBorderBlock;
          const wasObserved = hasInitialPlotResizeObservation;
          const curLiveBox = measureLiveBox(el);
          rawPlotWidth = nextW;
          rawPlotHeight = nextH;
          rawPlotBorderInline = nextBI;
          rawPlotBorderBlock = nextBB;
          lastPlotObservedBox = curLiveBox;
          hasInitialPlotResizeObservation = true;
          if (nextW !== null && nextW > 0) {
            plotWidth.value = Math.max(120, Math.floor(nextW));
          }
          syncBadgeFontPx();
          if (!plotDrag.isActive()) return;
          if (
            hasObservedSizeChanged(
              curLiveBox,
              nextW,
              nextH,
              nextBI,
              nextBB,
              prevW,
              prevH,
              prevBI,
              prevBB,
              wasObserved,
              plotDragStartBoxes,
            ) &&
            plotDrag.cancel()
          ) {
            plotDragStartBoxes?.clear();
            plotTracking = false;
            plotActive.value = -1;
          }
        });
        plotObserver.observe(el);
      },
      { flush: "post" },
    );

    // Keyboard-scrollable table wrapper overflow state (a2.14, a4.9)
    const tableWrap = ref<HTMLElement | null>(null);
    const tableEl = ref<HTMLElement | null>(null);
    const tableOverflow = ref(false);
    const { held, hold, release } = useHeldFocus();
    let tableObserver: ResizeObserver | undefined;

    function measureTableOverflow(): void {
      const el = tableWrap.value;
      tableOverflow.value = Boolean(
        el && (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth),
      );
    }

    watch(
      [tableWrap, tableEl],
      ([wrap, tbl]) => {
        tableObserver?.disconnect();
        tableObserver = undefined;
        measureTableOverflow();
        if (!wrap) held.value = false;
        if (!wrap || typeof ResizeObserver === "undefined") return;
        tableObserver = new ResizeObserver(() => measureTableOverflow());
        tableObserver.observe(wrap);
        if (tbl) tableObserver.observe(tbl);
      },
      { flush: "post" },
    );

    const tableContentKey = computed(() => {
      if (!tableView.value) return "";
      const norm = normalizePlotData({
        items: props.items ?? [],
        type: props.type,
        grouped: props.grouped,
        series: props.series ?? [],
        unit: props.unit,
      });
      return `${norm.columns.join("\0")}\x01${norm.rows.map((r) => r.join("\0")).join("\x02")}`;
    });

    watch(
      [tableView, tableContentKey],
      () => {
        if (tableView.value) measureTableOverflow();
        else tableOverflow.value = false;
      },
      { flush: "post" },
    );

    // Cancel active pointer transactions and reset cursor whenever plotted data, geometry inputs, loading/error, or chart mode change (a2.8, a4.7, a6.7).
    watch(
      () =>
        exactPlottedSnapshot([
          props.items,
          props.series,
          props.type,
          props.max,
          props.forecastFrom,
          props.unit,
          props.height,
          props.grouped,
          props.compact,
          props.values,
          props.showValues,
          props.axis,
          props.track,
          props.loading,
          Boolean(props.error),
          props.error,
          tableView.value,
        ]),
      () => {
        coreDrag.cancel();
        plotDrag.cancel();
        coreDragStartBoxes?.clear();
        plotDragStartBoxes?.clear();
        coreDragging.value = false;
        coreInspecting.value = false;
        plotTracking = false;
        cursor.value = -1;
        plotActive.value = -1;
      },
      { flush: "sync" },
    );

    onMounted(() => {
      syncBadgeFontPx();
      if (typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
        rootFontObserver = new MutationObserver(() => syncBadgeFontPx());
        rootFontObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["style", "class"],
        });
      }
      if (typeof window !== "undefined") {
        window.addEventListener("resize", syncBadgeFontPx);
      }
    });

    onUnmounted(() => {
      coreObserver?.disconnect();
      plotObserver?.disconnect();
      tableObserver?.disconnect();
      rootFontObserver?.disconnect();
      rootFontObserver = undefined;
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", syncBadgeFontPx);
      }
      lastCoreObservedBox = null;
      lastPlotObservedBox = null;
      coreDragStartBoxes?.clear();
      plotDragStartBoxes?.clear();
      coreClick.clear();
      plotClick.clear();
      hasInitialCoreResizeObservation = false;
      hasInitialPlotResizeObservation = false;
    });

    const selectableAttr = computed(() => String(selectable.value));

    function pick(item: J3ChartItem, index: number, seriesIndex: number): void {
      emit("select", item, index, seriesIndex);
    }

    function hasNumberedSeriesKey(legendEntries: readonly PlotLegendEntry[]): boolean {
      return (
        colorsRepeat(legendEntries.map((entry) => entry.color)) ||
        (isGroupedBarChart(props.type, props.grouped) && groupedBarColorsRepeat(props.items ?? [], props.series ?? []))
      );
    }

    function renderPlotKey(legendEntries: readonly PlotLegendEntry[], isCompact = false): VNode | null {
      if (!legendEntries.length) return null;
      const showIndexBadge = hasNumberedSeriesKey(legendEntries);
      return h(
        "div",
        { class: ["j3-plot-key", { "j3-plot-key--compact": isCompact }] },
        legendEntries.map((v, j) => {
          const color = v.color || CHART_SERIES_PALETTE[j % CHART_SERIES_PALETTE.length]!;
          return h("span", [
            h("i", { class: "j3-plot-key-dot", style: { backgroundColor: color }, "aria-hidden": "true" }),
            renderLegendSwatch({ ...v, color }, patternId),
            showIndexBadge
              ? h(
                  "small",
                  {
                    class: "j3-plot-series-index",
                    "data-series": v.seriesIndex,
                    "data-series-badge": String(v.seriesIndex + 1),
                  },
                  String(v.seriesIndex + 1),
                )
              : null,
            v.label,
          ]);
        }),
      );
    }

    function renderCoreChart(preNormalized?: NormalizedPlotData): VNode {
      const data = props.items ?? [];
      const seriesList = props.series ?? [];
      const n = data.length;
      const unit = props.unit || "";
      if (!n) {
        return h(J3EmptyState, { title: "No chart data", selectable: selectable.value });
      }

      const compact = props.compact || props.type === "sparkline";
      const donut = props.type === "donut";
      const line = LINE_TYPES.includes(props.type);
      const group = isGroupedBarChart(props.type, props.grouped);
      const normalized =
        preNormalized ??
        normalizePlotData({
          items: data,
          type: props.type,
          grouped: props.grouped,
          series: seriesList,
          unit,
        });
      const bars: (readonly J3ChartValueEntry[])[] = group
        ? data.map((v) => seriesValues(v))
        : data.map((v) => [v as J3ChartValueEntry]);

      let count = 1;
      for (let i = 0; i < bars.length; i++) {
        const len = bars[i]!.length;
        if (len > count) count = len;
      }

      const cells: { v: J3ChartValueEntry; i: number; j: number; num: number | null }[] = [];
      for (let i = 0; i < bars.length; i++) {
        const row = bars[i]!;
        for (let j = 0; j < row.length; j++) {
          const v = row[j]!;
          const normVal = normalized.bars[i]?.[j];
          cells.push({ v, i, j, num: normVal !== undefined ? normVal : finiteValue(v) });
        }
      }
      if (!cells.length) {
        return h(J3EmptyState, { title: "No series values", selectable: selectable.value });
      }

      const { minVal: baseMin, maxVal: baseMax, donutScale, donutScaledTotal, maxDigits } = computeCoreExtents(cells);
      const comparisonData = line && props.comparison?.length ? props.comparison : null;
      let minVal = baseMin;
      let maxVal = baseMax;
      if (comparisonData) {
        for (const item of comparisonData) {
          const fv = finiteValue(item);
          if (fv !== null) {
            if (!Number.isFinite(minVal) || fv < minVal) minVal = fv;
            if (!Number.isFinite(maxVal) || fv > maxVal) maxVal = fv;
          }
        }
      }

      const validMax = finiteNumber(props.max);
      const hasFinite = Number.isFinite(minVal) && Number.isFinite(maxVal);
      const hasNegative = hasFinite && minVal < 0;

      const autoTightSparkline = isSparklineHost && line && !hasNegative && hasFinite && validMax === null && maxVal > minVal;
      let domainMin: number;
      let domainMax: number;
      if (autoTightSparkline) {
        const span = maxVal - minVal;
        const padLo = span * 0.25;
        const padHi = span * 0.1;
        domainMin = Number.isFinite(minVal - padLo) ? Math.max(0, minVal - padLo) : minVal;
        domainMax = Number.isFinite(maxVal + padHi) ? maxVal + padHi : maxVal;
      } else if (!hasNegative) {
        // Non-negative path: bit-identical to v1.38 single-series parity specimens.
        domainMin = 0;
        const autoMax = hasFinite ? Math.max(1, maxVal) : 1;
        domainMax = validMax !== null && validMax > 0 ? validMax : autoMax;
      } else if (line) {
        domainMin = minVal;
        domainMax = validMax !== null ? validMax : maxVal;
        if (domainMax <= domainMin) domainMax = domainMin < 0 ? 0 : domainMin + 1;
      } else {
        domainMin = Math.min(0, minVal);
        domainMax = validMax !== null ? validMax : Math.max(0, maxVal);
        if (domainMax <= domainMin) domainMax = domainMin + 1;
      }
      const maximum = domainMax;

      const donutArcLengths: number[] =
        donut && donutScaledTotal > 0
          ? cells.map((entry) => {
              const segVal = Math.max(0, entry.num ?? 0);
              if (segVal <= 0) return 0;
              const len = (100 * (segVal / donutScale)) / donutScaledTotal;
              return Number.isFinite(len) && len > 0 ? Math.min(100, len) : 0;
            })
          : [];
      const drawableDonutIndices: number[] = donut
        ? donutArcLengths.reduce<number[]>((acc, len, idx) => {
            if (len > 0) acc.push(idx);
            return acc;
          }, [])
        : [];
      const isDrawableDonutIndex = (k: number): boolean =>
        !donut || (k >= 0 && k < donutArcLengths.length && donutArcLengths[k]! > 0);

      const activeIndex = donut
        ? drawableDonutIndices.includes(cursor.value)
          ? cursor.value
          : (drawableDonutIndices[0] ?? 0)
        : bounded(cursor.value, cells.length - 1, 0);
      const cell = cells[activeIndex]!;
      const selected = donut ? cursor.value >= 0 && isDrawableDonutIndex(cursor.value) : cursor.value >= 0;
      const name = (i: number): string => {
        const item = data[i];
        return isItemObject(item) && item.label ? item.label : String(i + 1);
      };
      const description = ({ i, j, v, num }: { i: number; j: number; v: J3ChartValueEntry; num: number | null }): string => {
        const vLabel = isValueObject(v) && v !== data[i] ? v.label : undefined;
        const sLabel = group ? vLabel || seriesName(seriesList[j], j) : null;
        return [name(i), sLabel, num === null ? "No data" : withUnit(num, unit)]
          .filter(Boolean)
          .join(" · ");
      };
      const activate = (k: number) => {
        if (k < 0 || !isDrawableDonutIndex(k)) return;
        const chosen = cells[k];
        if (chosen) {
          cursor.value = k;
          pick(data[chosen.i]!, chosen.i, chosen.j);
        }
      };

      const detailContent = slots.detail?.({
        item: selected ? data[cell.i] : undefined,
        index: selected ? cell.i : -1,
        seriesIndex: cell.j,
      }) as VNodeChild | undefined;
      const caption = h("figcaption", [
        h("output", { "aria-live": "polite", role: "tooltip" }, detailContent ?? (selected ? description(cell) : "")),
      ]);

      if (EXTRA_CHART_TYPES.includes(props.type)) {
        const extraValues = normalized.bars.map((row) => row[0] ?? null);
        const extra = renderExtraChart(
          { items: data, type: props.type, label: props.label, max: props.max, unit, compact: props.compact, values: extraValues },
          pick,
          selectableAttr.value,
          {
            caption: props.type === "hbar" ? caption : null,
            onActive: (idx) => {
              cursor.value = idx;
            },
          },
        );
        if (extra) return extra;
      }

      if (props.type === "treemap") {
        let globalMaxPos = 0;
        const rawIndexed = data.map((v, idx) => {
          const num = normalized.bars[idx]?.[0] ?? finiteValue(v);
          const rawWeight = Math.max(0, num ?? 0);
          if (rawWeight > globalMaxPos) globalMaxPos = rawWeight;
          return { v, idx, num, rawWeight };
        });
        const mid = Math.ceil(n / 2);
        const rawRows = [rawIndexed.slice(0, mid), rawIndexed.slice(mid)].filter((r) => r.length);
        const rowInfo = rawRows.map((row) => {
          let sum = 0;
          let hasPositive = false;
          for (let i = 0; i < row.length; i++) {
            const rw = row[i]!.rawWeight;
            if (rw > 0) {
              hasPositive = true;
              if (globalMaxPos > 0) sum += rw / globalMaxPos;
            }
          }
          const rawTotal = !hasPositive || globalMaxPos <= 0 ? 0 : Math.max(sum, MIN_POSITIVE_WEIGHT);
          return {
            row,
            isFallback: globalMaxPos > 0 && !hasPositive,
            rawTotal,
          };
        });
        const rowFlexWeights = normalizeFlexWeights(rowInfo.map((info) => info.rawTotal));
        const rows = rowInfo.map(({ row, isFallback }, rowIdx) => {
          const tileFlexWeights = normalizeFlexWeights(row.map((entry) => entry.rawWeight));
          return {
            rowWeight: rowFlexWeights[rowIdx]!,
            isFallback,
            tiles: row.map((entry, tileIdx) => ({
              ...entry,
              weight: tileFlexWeights[tileIdx]!,
            })),
          };
        });
        return h(
          "figure",
          {
            class: ["j3-chart", "j3-chart-treemap", { "j3-chart--compact": compact }],
            "data-j3-cmp": "J3Chart",
            "data-j3-selectable": selectableAttr.value,
          },
          [
            caption,
            h(
              "div",
              {
                class: "j3-treemap",
                style:
                  props.height !== undefined && Number.isFinite(props.height) && props.height > 0
                    ? { height: `${sanitizeSvgDimension(props.height, 160, 44)}px` }
                    : undefined,
              },
              rows.map(({ rowWeight, isFallback, tiles }) =>
                h(
                  "div",
                  {
                    class: ["j3-treemap-row", { "j3-treemap-row--fallback": isFallback }],
                    style: { flexGrow: formatCssFlexGrow(rowWeight) },
                  },
                  tiles.map(({ v, idx, num, weight }) =>
                    h(
                      "button",
                      {
                        type: "button",
                        style: { flexGrow: formatCssFlexGrow(weight), "--_j3-series": paintSeries(v, idx) },
                        onFocus: () => {
                          cursor.value = idx;
                        },
                        onBlur: () => {
                          cursor.value = -1;
                        },
                        onPointerenter: () => {
                          cursor.value = idx;
                        },
                        onPointerleave: () => {
                          cursor.value = -1;
                        },
                        onKeydown: (e: KeyboardEvent) => {
                          if (e.key === "Escape") cursor.value = -1;
                        },
                        onClick: () => activate(idx),
                      },
                      description({ i: idx, v: v as J3ChartValueEntry, j: 0, num }),
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      }

      const w = donut ? 160 : sanitizeSvgDimension(coreWidth.value, 560, 44);
      const ht = donut ? 160 : sanitizeSvgDimension(props.height, compact ? 44 : 160, 44);
      const axis = props.axis && !compact && !donut;
      const all = props.values === "all" || (props.values == null && cells.length <= 24 && props.showValues !== false);
      const labels = !line && !donut && props.values !== "none" && (props.values === "all" || (!compact && (props.showValues || all)));
      const midTick = roundTick(hasNegative ? domainLerp(domainMin, domainMax, 0.5) : maximum * 0.5);
      const axisFontPx = Math.max(DEFAULT_BADGE_FONT_PX, badgeFontPx.value);
      const axisCharW = axisFontPx * AXIS_CHAR_WIDTH_RATIO;
      const axisAscent = Math.ceil(axisFontPx * 1.2);
      const axisDescent = Math.ceil(axisFontPx * 0.34);
      const axisTickLineH = axisAscent + axisDescent + 2;
      const maxAxisX0 = Math.max(12, Math.floor(w * 0.4));
      const maxAxisTickChars = Math.max(1, Math.floor((maxAxisX0 - 8) / axisCharW));
      const fmtAxisTick = (val: number) => formatScaledTick(roundTick(val), 1, undefined, maxAxisTickChars);
      const axisTicks = [domainMax, domainMin, midTick].map(fmtAxisTick);
      // v1.38 starts the plot at 12 px plus 7 px per character. Wide or enlarged numbers need the estimate's room (A345).
      const x0 = axis
        ? Math.min(
            maxAxisX0,
            Math.max(
              12 + 7 * Math.max(...axisTicks.map((tick) => [...tick].length)),
              10 + Math.ceil(Math.max(...axisTicks.map(estimateTextEmWidth)) * axisFontPx),
            ),
          )
        : 0;
      const pitch = ((w - x0) * 0.84) / (n * count);
      const digits = maxDigits;
      const size = pitch < digits * 6.65 + 2 ? 10 : 11;
      const lanes = Math.min(5, Math.max(1, Math.ceil((digits * size * 0.61 + 1) / Math.max(1, pitch))));
      const top = labels ? Math.min(ht * 0.6, 18 + (lanes - 1) * 16) : axis ? 18 : 6;
      const printed: { x: number; y: number; half: number; value: string; index: number }[] = [];
      const bottom = ht - (axis ? 20 : 4) - (props.track ? 8 : 0);
      const step = (w - x0) / n;
      const axisXAvailSpan = Math.max(0, w - 2 - x0);
      let maxNameEm = AXIS_CHAR_WIDTH_RATIO;
      if (axis) {
        for (let i = 0; i < n; i++) {
          const em = estimateTextEmWidth(String(name(i)));
          if (em > maxNameEm) maxNameEm = em;
        }
      }
      const cappedNameEm = axis
        ? Math.min(maxNameEm, Math.max(AXIS_CHAR_WIDTH_RATIO, axisXAvailSpan / axisFontPx))
        : AXIS_CHAR_WIDTH_RATIO;
      const baseStride = axis ? Math.max(1, Math.ceil((cappedNameEm * axisFontPx + 12) / Math.max(1, step))) : 1;
      const stride = axis && n > 12 ? Math.max(baseStride, Math.ceil((n - 1) / 5)) : baseStride;
      const useDomainBounds = hasNegative || autoTightSparkline;
      const yNum = (num: number) =>
        useDomainBounds
          ? bottom - (bottom - top) * bounded(domainRatio(bounded(num, domainMax, domainMin), domainMin, domainMax), 1, 0)
          : bottom - (bottom - top) * bounded(domainRatio(bounded(num, maximum, 0), 0, maximum), 1, 0);
      const baselineY = hasNegative ? yNum(bounded(0, domainMax, domainMin)) : bottom;
      const x = (i: number) => (line && n > 1 ? x0 + ((w - x0) * i) / (n - 1) : x0 + step * (i + 0.5));

      function hit(e: MouseEvent | PointerEvent): number {
        const r = (e.currentTarget as Element).getBoundingClientRect();
        const px = ((e.clientX - r.left) * w) / (r.width || 1);
        const py = ((e.clientY - r.top) * ht) / (r.height || 1);
        if (donut) {
          if (!drawableDonutIndices.length) return -1;
          const arcTotal = drawableDonutIndices.reduce((sum, idx) => sum + donutArcLengths[idx]!, 0);
          if (arcTotal <= 0) return -1;
          let theta =
            (((Math.atan2(py - 80, px - 80) + Math.PI * 2.5) % (2 * Math.PI)) / (2 * Math.PI)) * arcTotal;
          let fallback = -1;
          for (let pos = 0; pos < drawableDonutIndices.length; pos++) {
            const idx = drawableDonutIndices[pos]!;
            const len = donutArcLengths[idx]!;
            fallback = idx;
            theta -= len;
            if (theta <= 0) return idx;
          }
          return fallback;
        }
        if (line) {
          let minDist = Infinity;
          let nearest = 0;
          for (let k = 0; k < cells.length; k++) {
            const entry = cells[k]!;
            const cy = entry.num !== null ? yNum(entry.num) : baselineY;
            const distance = (x(entry.i) - px) ** 2 + (cy - py) ** 2;
            if (distance < minDist) {
              minDist = distance;
              nearest = k;
            }
          }
          return nearest;
        }
        const col = bounded(Math.floor((px - x0) / step), n - 1, 0);
        const xWithin = (px - x0 - col * step) / step;
        const j = bounded(Math.floor(((xWithin - 0.08) / 0.84) * bars[col]!.length), bars[col]!.length - 1, 0);
        return Math.max(0, cells.findIndex((c) => c.i === col && c.j === j));
      }

      const chart: (VNode | null)[] = [];
      const basePattern = h(
        "pattern",
        { id: patternId, width: 6, height: 6, patternUnits: "userSpaceOnUse" },
        h("path", { d: "M0 6 6 0", stroke: "var(--color-v5-edge)" }),
      );
      chart.push(
        h("defs", group ? [basePattern, ...seriesPatternNodes(patternId)] : basePattern),
      );

      if (!compact && !donut) {
        const coreTickBy = (f: number): number => {
          const tickVal = hasNegative ? domainLerp(domainMin, domainMax, f) : maximum * f;
          return bounded(yNum(tickVal) + 4, ht - axisDescent, axisAscent);
        };
        const topTickBy = coreTickBy(1);
        const botTickBy = coreTickBy(0);
        const midTickBy = coreTickBy(0.5);
        const showBotTick = Math.abs(botTickBy - topTickBy) >= axisTickLineH;
        const showMidTick =
          showBotTick &&
          Math.abs(midTickBy - topTickBy) >= axisTickLineH &&
          Math.abs(botTickBy - midTickBy) >= axisTickLineH;
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          const tickVal = hasNegative ? domainLerp(domainMin, domainMax, f) : maximum * f;
          const yy = yNum(tickVal);
          chart.push(h("path", { d: `M${x0} ${yy}H${w}`, stroke: "var(--color-v5-line)" }));
          const showThisTick =
            axis && (f === 1 || (f === 0 && showBotTick) || (f === 0.5 && showMidTick));
          if (showThisTick) {
            const label = fmtAxisTick(tickVal);
            if (estimateTextEmWidth(label) * axisFontPx <= x0 - 6) {
              chart.push(svgText(x0 - 6, coreTickBy(f), label, "end"));
            }
          }
        }
      }

      if (props.type === "area") {
        chart.push(
          h(
            "defs",
            h("linearGradient", { id: `${patternId}-fade`, x1: 0, y1: 0, x2: 0, y2: 1 }, [
              h("stop", { offset: "0", "stop-color": "var(--color-v5-accent)", "stop-opacity": 0.42 }),
              h("stop", { offset: "1", "stop-color": "var(--color-v5-accent)", "stop-opacity": 0 }),
            ]),
          ),
        );
        let runStart = -1;
        let runPoints: string[] = [];
        const flushArea = (endIdx: number) => {
          if (runStart >= 0 && runPoints.length >= 2) {
            chart.push(
              h("polygon", {
                points: `${x(runStart)},${baselineY} ${runPoints.join(" ")} ${x(endIdx)},${baselineY}`,
                fill: `url(#${patternId}-fade)`,
              }),
            );
          }
          runStart = -1;
          runPoints = [];
        };
        for (let i = 0; i < n; i++) {
          const fv = finiteValue(data[i]);
          if (fv === null) {
            flushArea(i - 1);
          } else {
            if (runStart < 0) runStart = i;
            runPoints.push(`${x(i)},${yNum(fv)}`);
          }
        }
        flushArea(n - 1);
      }

      if (comparisonData) {
        const cn = comparisonData.length;
        const cx = (i: number) => (cn > 1 ? x0 + ((w - x0) * i) / (cn - 1) : x0 + (w - x0) / 2);
        for (let i = 1; i < cn; i++) {
          const prevVal = finiteValue(comparisonData[i - 1]);
          const curVal = finiteValue(comparisonData[i]);
          if (prevVal === null || curVal === null) continue;
          chart.push(
            h("line", {
              class: "j3-chart-comparison",
              x1: cx(i - 1),
              x2: cx(i),
              y1: yNum(prevVal),
              y2: yNum(curVal),
              stroke: "var(--color-v5-muted)",
              "stroke-width": 1.5,
              "stroke-dasharray": "4 4",
              "stroke-opacity": 0.7,
              "pointer-events": "none",
            }),
          );
        }
      }

      if (line && props.type !== "scatter") {
        const forecastThreshold = props.forecastFrom ?? (props.type === "forecast" ? Math.ceil(n * 0.7) : n);
        for (let i = 1; i < n; i++) {
          const prevVal = finiteValue(data[i - 1]);
          const curVal = finiteValue(data[i]);
          if (prevVal === null || curVal === null) continue;
          const rawItem = data[i];
          const itemObj = isItemObject(rawItem) ? rawItem : null;
          chart.push(
            h("line", {
              x1: x(i - 1),
              x2: x(i),
              y1: yNum(prevVal),
              y2: yNum(curVal),
              stroke:
                moneyFill(itemObj) ||
                resolveChartColor(itemObj?.color) ||
                seriesMoneyFill(seriesList[0]) ||
                resolveSeriesColor(seriesList[0]) ||
                "var(--color-v5-accent)",
              "stroke-width": 2,
              "stroke-dasharray": i >= forecastThreshold ? "6 4" : undefined,
            }),
          );
        }
      }

      let acc = 0;
      let lastAxisRight = -Infinity;
      const showGroupedBadges = group && hasNumberedSeriesKey(normalized.legend);
      if (donut && !drawableDonutIndices.length) {
        chart.push(
          h("circle", {
            cx: 80,
            cy: 80,
            r: 60,
            pathLength: 100,
            stroke: "var(--color-v5-track)",
            fill: "none",
            "stroke-width": 32,
            "stroke-dasharray": "100 0",
            transform: "rotate(-90 80 80)",
          }),
        );
      }

      for (let k = 0; k < cells.length; k++) {
        const { v, i, j, num } = cells[k]!;
        const hot = selected && activeIndex === k;
        const vObj = isValueObject(v) ? v : null;
        const dObj = isItemObject(data[i]) ? data[i] : null;
        const flow = moneyFill(vObj) || seriesMoneyFill(seriesList[j]) || moneyFill(dObj);
        const ink =
          flow ||
          paintSeries(
            v,
            group ? j : donut ? i : vObj?.series || 0,
            group ? seriesList[j] : isSparklineHost ? seriesList[0] : undefined,
          );
        if (donut) {
          const len = donutArcLengths[k] ?? 0;
          if (len > 0) {
            chart.push(
              h("circle", {
                cx: 80,
                cy: 80,
                r: 60,
                pathLength: 100,
                stroke: ink,
                opacity: selected && !hot ? 0.55 : 1,
                fill: "none",
                "stroke-width": 32,
                "stroke-dasharray": `${len} ${Math.max(0, 100 - len)}`,
                "stroke-dashoffset": -acc,
                transform: "rotate(-90 80 80)",
              }),
            );
            acc += len;
          }
          continue;
        }

        const barWidth = (step * 0.84) / bars[i]!.length;
        const start = x0 + step * (i + 0.08) + barWidth * j;
        const ww = Math.max(0.7, barWidth - Math.min(2, barWidth * 0.1));
        if (hot && !line && !compact) {
          chart.push(h("line", { x1: x(i), x2: x(i), y1: top, y2: bottom, stroke: "var(--color-v5-subtle)" }));
        }
        if (line) {
          if (hot) {
            chart.push(
              h("path", {
                d: `M${x(i)} ${top}V${bottom}`,
                stroke: "var(--color-v5-edge)",
                "stroke-dasharray": "3 3",
              }),
            );
          }
          if (num === null) {
            chart.push(svgText(x(i), bottom - 4, "—", "middle", "var(--color-v5-muted)"));
          } else {
            const isolated =
              (i === 0 || itemMissing(data[i - 1])) &&
              (i === n - 1 || itemMissing(data[i + 1]));
            if (!compact || hot || isolated) {
              chart.push(
                h("circle", {
                  cx: x(i),
                  cy: yNum(num),
                  r: 3,
                  fill:
                    flow ||
                    (hot
                      ? "var(--color-v5-heading)"
                      : props.type === "scatter" || isolated
                        ? resolveChartColor(dObj?.color) || resolveSeriesColor(seriesList[0]) || "var(--color-v5-accent)"
                        : isSparklineHost
                          ? resolveChartColor(dObj?.color) || resolveSeriesColor(seriesList[0]) || "var(--color-v5-bright)"
                          : "var(--color-v5-bright)"),
                }),
              );
            }
          }
        } else {
          const valY = num === null ? top : yNum(num);
          const rx = Math.min(3, ww / 4);
          if (num === null) {
            chart.push(svgText(start + ww / 2, bottom - 4, "—", "middle", "var(--color-v5-muted)"));
          } else {
            const barTop = hasNegative ? Math.min(baselineY, valY) : valY;
            const barHeight = hasNegative ? Math.max(1, Math.abs(baselineY - valY)) : Math.max(1, bottom - valY);
            const barProps: Record<string, unknown> = {
              rx,
              "data-bar": `${i}-${j}`,
            };
            if (group) {
              barProps.class = "j3-chart-bar";
              barProps["data-series"] = j;
            }
            chart.push(
              svgRect(start, barTop, ww, barHeight, hot && !flow ? "var(--color-v5-bright)" : ink, barProps),
            );
            if (group && j >= 1) {
              const pat = seriesPatternId(patternId, j);
              if (pat) {
                chart.push(
                  svgRect(start, barTop, ww, barHeight, `url(#${pat})`, {
                    class: "j3-chart-pattern",
                    "data-series": j,
                    rx,
                  }),
                );
              }
            }
            if (showGroupedBadges) {
              const badgeLabel = String(j + 1);
              const badgeW = badgeBoxWidth(badgeLabel, badgeFontPx.value);
              const badgeH = badgeBoxHeight(badgeFontPx.value);
              const halfW = badgeW / 2;
              const halfH = badgeH / 2;
              if (halfW * 2 <= w && halfH * 2 <= ht) {
                chart.push(
                  h(
                    "text",
                    {
                      class: "j3-plot-series-badge",
                      x: bounded(start + ww / 2, w - halfW, halfW),
                      y: bounded(barTop + barHeight / 2, ht - halfH, halfH),
                      "text-anchor": "middle",
                      "dominant-baseline": "central",
                      "font-size": 11,
                      fill: "var(--color-v5-text)",
                      stroke: "var(--color-v5-canvas)",
                      "stroke-width": BADGE_STROKE_WIDTH,
                      "paint-order": "stroke",
                      "aria-hidden": "true",
                      "data-bar": `${i}-${j}`,
                      "data-series": j,
                      "data-series-badge": badgeLabel,
                    },
                    badgeLabel,
                  ),
                );
              }
            }
          }
          const forecastNum = vObj ? finiteNumber(vObj.forecast) : null;
          if (forecastNum !== null && num !== null && forecastNum > num) {
            const cap = yNum(forecastNum);
            chart.push(
              svgRect(start, cap, ww, valY - cap, ink, {
                class: "j3-forecast-cap",
                "fill-opacity": 0.32,
                rx,
              }),
            );
          }
          const barValText =
            num === null
              ? ""
              : Math.abs(num) >= 1e15 || (num !== 0 && Math.abs(num) < 1e-6)
                ? formatScaledTick(num, 1, undefined, Math.max(6, Math.floor((w - 4) / (size * 0.66))))
                : numberText(num);
          if (labels && num !== null && (all || ww >= 7 * barValText.length || hot)) {
            const value = barValText;
            const half = value.length * size * 0.31;
            const cx = bounded(start + ww / 2, w - half - 1, half + 1);
            const labelAnchorY = forecastNum !== null && forecastNum > num ? yNum(forecastNum) : valY;
            let cy = hasNegative && num < 0
              ? Math.min(bottom - 2, Math.max(size + 1, labelAnchorY - 5))
              : Math.max(size + 1, labelAnchorY - 5);
            const maxTries = Math.min(cells.length, lanes + 2);
            for (let lane = 0; lane < maxTries; lane++) {
              const overlap = printed.find((t) => Math.abs(t.x - cx) < t.half + half + 1 && Math.abs(t.y - cy) < size + 5);
              if (!overlap) break;
              cy = overlap.y - size - 5;
            }
            if (cy < size) cy = size + 1 + (k % lanes) * (size + 5);
            printed.push({ x: cx, y: cy, half, value, index: k });
          }
        }
        if (props.track && j === 0) {
          const trackPct = bounded(dObj?.track, 100, 0);
          chart.push(svgRect(x0 + i * step + 1, bottom + 4, step - 2, 3, "var(--color-v5-track)", { rx: 1.5 }));
          chart.push(
            svgRect(x0 + i * step + 1, bottom + 4, ((step - 2) * trackPct) / 100, 3, "var(--color-v5-bright)", {
              rx: 1.5,
              class: "j3-chart-track",
            }),
          );
        }
        const showAxisLabel =
          axis &&
          j === 0 &&
          axisXAvailSpan >= axisCharW &&
          (i % stride === 0 || (n > 12 && i === n - 1 && (n - 1) % stride >= Math.ceil(stride * 0.6)));
        if (showAxisLabel) {
          const anchor = line && n > 1 && i === 0 ? "start" : line && n > 1 && i === n - 1 ? "end" : "middle";
          const slotPx =
            stride >= n ? axisXAvailSpan : Math.min(axisXAvailSpan, Math.max(axisCharW, stride * step - 8));
          const displayName = truncateTextToEmWidth(name(i), slotPx / axisFontPx);
          if (displayName) {
            const labelW = estimateTextEmWidth(displayName) * axisFontPx;
            const midX = (x0 + w - 2) / 2;
            const lx =
              anchor === "start"
                ? bounded(x(i), Math.max(x0, w - 2 - labelW), x0)
                : anchor === "end"
                  ? bounded(x(i), w, Math.min(w, x0 + labelW)) // ends under the last point, as v1.38 (A410)
                  : bounded(x(i), Math.max(midX, w - 2 - labelW / 2), Math.min(midX, x0 + labelW / 2));
            const labelLeft = anchor === "start" ? lx : anchor === "end" ? lx - labelW : lx - labelW / 2;
            const labelRight = labelLeft + labelW;
            if (labelLeft >= lastAxisRight + 6) {
              chart.push(svgText(lx, ht - 3, displayName, anchor));
              lastAxisRight = labelRight;
            }
          }
        }
      }

      for (const t of printed) {
        chart.push(
          h(
            "text",
            {
              x: t.x,
              y: t.y,
              "text-anchor": "middle",
              class: "j3-chart-value",
              "data-value-index": t.index,
              "font-size": size,
              fill: "var(--color-v5-text)",
              stroke: "var(--color-v5-canvas)",
              "stroke-width": 2,
              "paint-order": "stroke",
            },
            t.value,
          ),
        );
      }

      const donutHasSlices = !donut || drawableDonutIndices.length > 0;
      const donutActivePos = donut ? Math.max(0, drawableDonutIndices.indexOf(activeIndex)) : 0;
      const surfaceAria = donutHasSlices
        ? {
            role: "slider",
            tabindex: 0,
            "aria-label": props.label || "Chart",
            "aria-valuemin": 1,
            "aria-valuemax": donut ? drawableDonutIndices.length : cells.length,
            "aria-valuenow": donut ? donutActivePos + 1 : activeIndex + 1,
            "aria-valuetext": description(cell),
          }
        : {
            role: "img",
            "aria-label": `${props.label || "Chart"} · No data`,
          };

      const surface = h(
        "svg",
        {
          class: "j3-point",
          direction: "ltr",
          "data-columns": n,
          "data-marks": cells.length,
          ...surfaceAria,
          viewBox: `0 0 ${w} ${ht}`,
          style: { height: `${ht}px` },
          onPointerdown: (e: PointerEvent) => {
            e.preventDefault();
            const initialHit = hit(e);
            if (initialHit < 0) return;
            const pid = e.pointerId;
            const before = cursor.value;
            let cancelledOnRelease = false;
            if (
              !coreDrag.start(e, {
                move: (ev) => {
                  cursor.value = hit(ev);
                },
                commit: (ev) => {
                  const startSnap = coreDragStartBoxes?.get(pid) ?? null;
                  if (startSnap !== null && hasLiveBoxChanged(measureLiveBox(coreRoot.value), startSnap.live)) {
                    cancelledOnRelease = true;
                    coreClick.suppress(pid);
                    coreInspecting.value = false;
                    cursor.value = -1;
                    return;
                  }
                  const idx = ev ? hit(ev) : cursor.value;
                  coreClick.suppress(pid);
                  if (idx >= 0) activate(idx);
                },
                restore: () => {
                  cursor.value = before;
                },
                finish: (result) => {
                  coreDragStartBoxes?.delete(pid);
                  coreDragging.value = coreDrag.isActive();
                  if (result === "commit" && !cancelledOnRelease) {
                    coreInspecting.value = true;
                  } else {
                    coreClick.suppress(pid);
                  }
                },
              })
            ) {
              if (e.button === 0 && coreDrag.isActive()) {
                coreClick.suppress(pid);
              }
              return;
            }
            coreClick.begin(pid);
            const startSnap = captureDragStartSnapshot(
              coreRoot.value,
              hasInitialCoreResizeObservation,
              rawCoreWidth,
              rawCoreHeight,
              lastCoreObservedBox,
              rawCoreBorderInline,
              rawCoreBorderBlock,
            );
            if (startSnap) {
              (coreDragStartBoxes ??= new Map()).set(pid, startSnap);
            }
            coreDragging.value = true;
            cursor.value = initialHit;
          },
          onPointerup: (e: PointerEvent) => coreClick.release(e.pointerId),
          onPointermove: (e: PointerEvent) => {
            if (!coreDragging.value && !e.buttons) cursor.value = hit(e);
          },
          onPointerenter: () => {
            coreInspecting.value = false;
          },
          onPointerleave: () => {
            if (!coreDragging.value && !coreInspecting.value) cursor.value = -1;
          },
          onClick: (e: MouseEvent) => {
            if (coreClick.consume(e)) return;
            const idx = hit(e);
            if (idx >= 0) activate(idx);
          },
          onKeydown: (e: KeyboardEvent) => {
            if (e.key === "Escape") {
              cursor.value = -1;
              return;
            }
            if (donut) {
              if (!drawableDonutIndices.length) return;
              const pos = drawableDonutIndices.indexOf(cursor.value);
              const safePos = pos >= 0 ? pos : 0;
              const currentIdx = drawableDonutIndices[safePos]!;
              press(e, () => activate(currentIdx));
              navigation(e, safePos, drawableDonutIndices.length, (nextPos) => {
                cursor.value = drawableDonutIndices[nextPos]!;
              });
              return;
            }
            press(e, () => activate(activeIndex));
            navigation(e, activeIndex, cells.length, (k) => {
              cursor.value = k;
            });
          },
          onFocus: () => {
            if (donut) {
              if (!drawableDonutIndices.length) {
                cursor.value = -1;
              } else if (cursor.value < 0 || !isDrawableDonutIndex(cursor.value)) {
                cursor.value = drawableDonutIndices[0]!;
              }
              return;
            }
            if (cursor.value < 0) cursor.value = 0;
          },
          onBlur: () => {
            cursor.value = -1;
          },
        },
        chart,
      );

      const activeX = x(cell.i);
      const activeY = cell.num !== null ? yNum(cell.num) : baselineY;
      const tipOnLeft = activeX > w * 0.55;
      const tipTopPx = Math.round(10 + bounded(activeY - 12, Math.max(8, ht - 30), 6));
      const tipEdgePx = tipOnLeft
        ? Math.round(12 + Math.max(4, w - activeX + 10))
        : Math.round(12 + Math.max(4, activeX + 10));
      const tipMaxW = Math.max(48, Math.round(w + 24 - tipEdgePx - 8));
      const coreCaption =
        !compact && !donut && selected
          ? h(
              "figcaption",
              {
                class: "j3-chart-tip-inline",
                style: tipOnLeft
                  ? { top: `${tipTopPx}px`, right: `${tipEdgePx}px`, left: "auto", maxWidth: `${tipMaxW}px` }
                  : { top: `${tipTopPx}px`, left: `${tipEdgePx}px`, right: "auto", maxWidth: `${tipMaxW}px` },
              },
              [h("output", { "aria-live": "polite", role: "tooltip" }, detailContent ?? description(cell))],
            )
          : caption;

      return h(
        "figure",
        {
          class: ["j3-chart", { "j3-chart--compact": compact, "j3-chart--donut": donut }],
          ref: coreRoot,
          "data-j3-cmp": "J3Chart",
          "data-j3-selectable": selectableAttr.value,
        },
        [
          coreCaption,
          compact && showGroupedBadges && normalized.legend.length ? renderPlotKey(normalized.legend, true) : null,
          surface,
          donut
            ? h(
                "div",
                { class: "j3-donut-key" },
                data.map((v, i) => {
                  const fv = finiteValue(v);
                  const drawable = isDrawableDonutIndex(i);
                  return h(
                    J3Button,
                    {
                      variant: "tertiary",
                      selectable: false,
                      disabled: !drawable,
                      onClick: drawable ? () => activate(i) : undefined,
                      onPointerenter: drawable
                        ? () => {
                            cursor.value = i;
                          }
                        : undefined,
                      onPointerleave: drawable
                        ? () => {
                            cursor.value = -1;
                          }
                        : undefined,
                      onFocus: drawable
                        ? () => {
                            cursor.value = i;
                          }
                        : undefined,
                      onBlur: drawable
                        ? () => {
                            cursor.value = -1;
                          }
                        : undefined,
                    },
                    () => [
                      h("i", { class: "j3-chart-dot", style: { background: paintSeries(v, i) }, "aria-hidden": "true" }),
                      h("span", { class: "j3-donut-key-name" }, itemLabel(v)),
                      h("strong", fv === null ? "—" : withUnit(fv, unit)),
                    ],
                  );
                }),
              )
            : !axis && !compact
              ? h(
                  "div",
                  { class: "j3-axis" },
                  data.map((_, i) => h("small", name(i))),
                )
              : null,
        ],
      );
    }

    function renderTableFallback(title: string, columns: readonly string[], rows: readonly (readonly unknown[])[]): VNode {
      const numericCols = columns.map((_, j) => rows.some((r) => typeof r[j] === "number"));
      // Private semantic table view matching v1.38 table.lines until J3Table lands in C3-10.
      return withDirectives(h(
        "div",
        {
          class: "j3-plot-table-wrap",
          ref: tableWrap,
          role: "region",
          "aria-label": title,
          tabindex: tableOverflow.value || held.value ? 0 : undefined,
          onFocus: hold,
          onBlur: release,
        },
        [
          h("table", { class: "j3-plot-table", ref: tableEl }, [
            h("caption", { class: "j3-chart-sr" }, title),
            h(
              "thead",
              h(
                "tr",
                columns.map((col, j) =>
                  h("th", { scope: "col", class: numericCols[j] ? "j3-plot-table-num" : undefined }, col),
                ),
              ),
            ),
            h(
              "tbody",
              rows.map((row) =>
                h(
                  "tr",
                  row.map((val, j) =>
                    h("td", { class: numericCols[j] ? "j3-plot-table-num" : undefined }, numeric(val)),
                  ),
                ),
              ),
            ),
          ]),
        ],
      ), [[vJ3Scroll]]);
    }

    function renderView(): VNode {
      if (props.loading) {
        return h(J3Skeleton, {
          lines: 4,
          label: `Loading ${props.label || "chart"}`,
          selectable: selectable.value,
        });
      }
      if (props.error) {
        return h(J3ErrorState, {
          title: "Data unavailable",
          message: props.error,
          retry: true,
          selectable: selectable.value,
          onRetry: () => emit("retry"),
        });
      }
      const items = props.items ?? [];
      const seriesList = props.series ?? [];
      if (!items.length) {
        return h(J3EmptyState, {
          title: "No observations",
          selectable: selectable.value,
        });
      }

      const special = SPECIAL_CHART_TYPES.includes(props.type);

      if ((props.compact || props.type === "sparkline") && !special) {
        return renderCoreChart();
      }

      const normalized = normalizePlotData({
        items,
        type: props.type,
        grouped: props.grouped,
        series: seriesList,
        unit: props.unit,
      });
      const { columns, rows, legend, describe } = normalized;
      const title = props.label || "Chart";
      const count = rows.length;
      const activeIdx = bounded(plotActive.value, count - 1, 0);
      const updateActive = (k: number): number => {
        const next = bounded(k, count - 1, 0);
        plotActive.value = next;
        return next;
      };
      const resolvedPlotWidth = sanitizeSvgDimension(plotWidth.value, props.compact ? 170 : 480, 44);
      const hitPlot = (e: MouseEvent | PointerEvent): number => {
        const target = e.currentTarget as Element;
        const directNode = (e.target as Element | null)?.closest?.("[data-plot-index]") as HTMLElement | null;
        if (directNode && target.contains(directNode)) {
          return updateActive(Number(directNode.dataset.plotIndex));
        }
        if (typeof document !== "undefined" && typeof document.elementFromPoint === "function") {
          const node = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-plot-index]") as HTMLElement | null;
          if (node && target.contains(node)) {
            return updateActive(Number(node.dataset.plotIndex));
          }
        }
        const svg = target.querySelector("svg.j3-plot-svg");
        const box = (svg ?? target).getBoundingClientRect();
        const svgWidth = Number(svg?.getAttribute("data-plot-width")) || resolvedPlotWidth || 1;
        const left = Number(svg?.getAttribute("data-plot-left")) || 0;
        const right = Number(svg?.getAttribute("data-plot-right")) || svgWidth;
        const px = ((e.clientX - box.left) * svgWidth) / (box.width || 1);
        const span = Math.max(1, right - left);
        return updateActive(Math.floor(((px - left) / span) * count));
      };

      const bodyAttrs: Record<string, unknown> = special
        ? {
            role: "slider",
            tabindex: 0,
            "aria-label": title,
            "aria-valuemin": 1,
            "aria-valuemax": count,
            "aria-valuenow": activeIdx + 1,
            "aria-valuetext": describe(activeIdx),
            onFocus: () => updateActive(activeIdx),
            onBlur: () => {
              plotActive.value = -1;
            },
            onKeydown: (e: KeyboardEvent) => {
              if (e.key === "Escape") {
                plotActive.value = -1;
                return;
              }
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                const currentItems = props.items ?? [];
                if (activeIdx >= 0 && activeIdx < currentItems.length) {
                  pick(currentItems[activeIdx]!, activeIdx, 0);
                }
              } else {
                navigation(e, activeIdx, count, updateActive);
              }
            },
            onPointerdown: (e: PointerEvent) => {
              const pid = e.pointerId;
              const before = plotActive.value;
              let cancelledOnRelease = false;
              if (
                plotDrag.start(e, {
                  move: hitPlot,
                  commit: (ev) => {
                    const startSnap = plotDragStartBoxes?.get(pid) ?? null;
                    if (startSnap !== null && hasLiveBoxChanged(measureLiveBox(plotHost.value), startSnap.live)) {
                      cancelledOnRelease = true;
                      plotClick.suppress(pid);
                      plotActive.value = -1;
                      return;
                    }
                    const idx = ev ? hitPlot(ev) : plotActive.value;
                    plotClick.suppress(pid);
                    const currentItems = props.items ?? [];
                    if (idx >= 0 && idx < currentItems.length) {
                      pick(currentItems[idx]!, idx, 0);
                    }
                  },
                  restore: () => {
                    plotActive.value = before;
                  },
                  finish: (result) => {
                    plotDragStartBoxes?.delete(pid);
                    plotTracking = plotDrag.isActive();
                    if (result !== "commit" || cancelledOnRelease) {
                      plotClick.suppress(pid);
                    }
                  },
                })
              ) {
                plotClick.begin(pid);
                const startSnap = captureDragStartSnapshot(
                  plotHost.value,
                  hasInitialPlotResizeObservation,
                  rawPlotWidth,
                  rawPlotHeight,
                  lastPlotObservedBox,
                  rawPlotBorderInline,
                  rawPlotBorderBlock,
                );
                if (startSnap) {
                  (plotDragStartBoxes ??= new Map()).set(pid, startSnap);
                }
                plotTracking = true;
                hitPlot(e);
              } else if (e.button === 0 && plotDrag.isActive()) {
                plotClick.suppress(pid);
              }
            },
            onPointerup: (e: PointerEvent) => plotClick.release(e.pointerId),
            onPointermove: (e: PointerEvent) => {
              if (!plotTracking && !e.buttons) hitPlot(e);
            },
            onPointerleave: () => {
              if (!plotTracking) plotActive.value = -1;
            },
            onClick: (e: MouseEvent) => {
              if (plotClick.consume(e)) return;
              const idx = hitPlot(e);
              const currentItems = props.items ?? [];
              if (idx >= 0 && idx < currentItems.length) {
                pick(currentItems[idx]!, idx, 0);
              }
            },
          }
        : {};

      const specialDetail =
        special && plotActive.value >= 0
          ? (slots.detail?.({
              item: items[activeIdx],
              index: activeIdx,
              seriesIndex: 0,
            }) as VNodeChild | undefined)
          : undefined;
      const specialTip =
        special && plotActive.value >= 0
          ? h("output", { class: "j3-plot-tip", "aria-live": "polite", role: "tooltip" }, specialDetail ?? describe(activeIdx))
          : null;

      // Compact special chart: render the special SVG cleanly without header/table toggle (a2.10),
      // keeping a compact visible series key whenever numbered plot badges are active (a10.7).
      if (props.compact && special) {
        return h(
          "figure",
          {
            class: ["j3-chart", "j3-chart--compact"],
            ref: plotHost,
            "data-j3-cmp": "J3Chart",
            "data-j3-selectable": selectableAttr.value,
          },
          [
            hasNumberedSeriesKey(legend) ? renderPlotKey(legend, true) : null,
            h("div", { class: "j3-plot-body", ...bodyAttrs }, [
              drawSpecialSeries(
                {
                  items,
                  type: props.type,
                  height: props.height,
                  unit: props.unit,
                  max: props.max,
                  compact: true,
                  series: seriesList,
                  patternId,
                  normalized,
                  badgeFontPx: badgeFontPx.value,
                },
                resolvedPlotWidth,
                plotActive.value >= 0 ? activeIdx : -1,
              ),
              specialTip,
            ]),
          ],
        );
      }

      return h(
        "div",
        {
          class: "j3-plot",
          ref: plotHost,
          "data-j3-cmp": "J3Chart",
          "data-j3-selectable": selectableAttr.value,
        },
        [
          h("div", { class: "j3-plot-top" }, [
            h("strong", { class: "j3-plot-title" }, title),
            h(
              J3Button,
              {
                variant: "tertiary",
                class: "j3-plot-toggle",
                selectable: false,
                "aria-pressed": tableView.value,
                onClick: () => {
                  tableView.value = !tableView.value;
                },
              },
              () => (tableView.value ? "View as chart" : "View as table"),
            ),
          ]),
          tableView.value
            ? renderTableFallback(title, columns, rows)
            : [
                renderPlotKey(legend),
                h("div", { class: "j3-plot-body", ...bodyAttrs }, [
                  special
                    ? drawSpecialSeries(
                        {
                          items,
                          type: props.type,
                          height: props.height,
                          unit: props.unit,
                          max: props.max,
                          series: seriesList,
                          patternId,
                          normalized,
                          badgeFontPx: badgeFontPx.value,
                        },
                        resolvedPlotWidth,
                        plotActive.value >= 0 ? activeIdx : -1,
                      )
                    : renderCoreChart(normalized),
                  specialTip,
                ]),
              ],
        ],
      );
    }

    return () => cloneVNode(renderView(), attrs);
  },
});
</script>
