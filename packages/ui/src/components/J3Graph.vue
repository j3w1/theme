<script lang="ts">
import {
  Comment,
  computed,
  defineComponent,
  h,
  nextTick,
  onMounted,
  onUnmounted,
  readonly,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
  type VNodeChild,
} from "vue";
import { useJ3Config, useSelectable, type J3Selectable } from "../config";
import type {
  J3GraphControls,
  J3GraphDensity,
  J3GraphGroup,
  J3GraphLayout,
  J3GraphLayoutPlacement,
  J3GraphLegendItem,
  J3GraphLegendSlotProps,
  J3GraphLink,
  J3GraphMethods,
  J3GraphNode,
  J3GraphNodeId,
  J3GraphPulseOptions,
  J3GraphSlotProps,
  J3GraphSlots,
} from "../metadata/graph";
import {
  COMET_PAUSE_MS,
  COMET_SPEED_PX_PER_SEC,
  MAX_VIEWPORT_HEIGHT,
  MIN_VIEWPORT_HEIGHT,
  clampNumber,
  computeGraphCoords,
  computeGraphEdges,
  computeGraphRegions,
  graphKey,
  graphLabel,
  resolveGraphColor,
  resolvePulseKindColor,
  resolveRegionColor,
  sampleComet,
  useGraphDrag,
  type GraphCometFrame,
  type ResolvedRegionColor,
} from "../primitives/graph";
import J3Button from "./J3Button.vue";
import J3NodeChip from "./J3NodeChip.vue";
import J3Status, { type J3StatusState } from "./J3Status.vue";

export type {
  J3GraphColorRole,
  J3GraphControls,
  J3GraphDensity,
  J3GraphEvents,
  J3GraphGroup,
  J3GraphLayout,
  J3GraphLayoutFn,
  J3GraphLayoutInput,
  J3GraphLayoutPlacement,
  J3GraphLayoutResult,
  J3GraphLegendItem,
  J3GraphLegendSlotProps,
  J3GraphLink,
  J3GraphMethods,
  J3GraphNode,
  J3GraphNodeId,
  J3GraphProps,
  J3GraphPulseKind,
  J3GraphPulseOptions,
  J3GraphSlotProps,
  J3GraphSlots,
} from "../metadata/graph";

const NODE_SLOT_NAMES = ["glyph", "label", "title", "state", "time", "meta", "counts"] as const;

interface CometRun {
  startMs: number;
  color: string;
  oneShot: boolean;
  frozenDist: number | null;
}

interface SnapshotEntry {
  left: number;
  top: number;
  w: number;
  h: number;
  d: string | null;
  x: string | null;
  y: string | null;
}

const MOTION_REGULAR_MS = 140;

export default /* @__PURE__ */ defineComponent({
  name: "J3Graph",
  props: {
    nodes: { type: Array as PropType<readonly J3GraphNode[]>, default: () => [] },
    links: { type: Array as PropType<readonly J3GraphLink[]>, default: () => [] },
    groups: { type: Array as PropType<readonly J3GraphGroup[]>, default: () => [] },
    legend: { type: Array as PropType<readonly J3GraphLegendItem[]>, default: () => [] },
    modelValue: { type: [String, Number] as PropType<J3GraphNodeId>, default: undefined },
    height: { type: Number, default: 400 },
    label: { type: String, default: undefined },
    density: { type: String as PropType<J3GraphDensity>, default: "default" },
    layout: { type: [String, Function] as PropType<J3GraphLayout>, default: "auto" },
    highlight: { type: Array as PropType<readonly J3GraphNodeId[]>, default: () => [] },
    controls: { type: [Boolean, String] as PropType<J3GraphControls>, default: true },
    selectable: { type: [Boolean, String] as PropType<J3Selectable>, default: undefined },
  },
  emits: {
    "update:modelValue": (_value: J3GraphNodeId) => true,
    select: (_node: J3GraphNode) => true,
    hover: (_nodeId: J3GraphNodeId | null) => true,
    "route-failed": (_linkIds: readonly (string | number)[]) => true,
    "layout-error": (_error: unknown) => true,
  },
  slots: Object as SlotsType<J3GraphSlots>,
  setup(props, { slots, emit, expose }) {
    const config = useJ3Config();
    const selectable = useSelectable("content", () => props.selectable);
    const viewport = ref<HTMLDivElement | null>(null);
    const zoom = ref(1);
    const fitZoom = ref(1);
    const dx = ref(0);
    const dy = ref(0);
    const cursor = ref(0);
    const narrow = ref(false);
    const coarse = ref(false);
    const dimensions = ref<number[]>([]);
    const hoveredEdge = ref<string | number | null>(null);
    const comets = ref<Record<string, GraphCometFrame>>({});
    const inks = ref<Record<string, ResolvedRegionColor>>({});
    const mediaReduced = ref(false);
    const uid = useId();

    const pointers = new Map<number, { x: number; y: number }>();
    const pressed = new Set<number>();
    const cometRuns = new Map<string, CometRun>();
    const logged = new Set<string>();
    const activeAnimations = new Set<Animation>();

    let cometRaf = 0;
    let resizer: ResizeObserver | null = null;
    let reducedMql: MediaQueryList | null = null;
    let coarseMql: MediaQueryList | null = null;
    let ready = false;
    let previousSignature = "";
    let lastLayout: J3GraphLayout | undefined;
    let scheduled = false;
    let serial = 0;
    let failedSignature = "";
    let priorSnapshot: Map<Element, SnapshotEntry> | null = null;
    let corrections = 0;
    let startView: [number, number, number] = [0, 0, 1];
    let fingers: { x: number; y: number }[] | null = null;

    const compact = computed(() => props.density === "compact");
    const custom = computed(() => typeof props.layout === "function");
    const fixed = computed(() => props.layout === "fixed" || custom.value);
    const interactive = computed(() => props.controls === true || props.controls === "external");
    const zoomed = computed(() => zoom.value > fitZoom.value * 1.001);

    const placement = shallowRef<{
      nodes: Map<J3GraphNodeId, J3GraphLayoutPlacement>;
      groups: Map<J3GraphNodeId, J3GraphLayoutPlacement>;
    }>({
      nodes: new Map(),
      groups: new Map(),
    });

    const isReduced = (): boolean => {
      if (config.value.motion === "reduce" || mediaReduced.value) return true;
      if (viewport.value?.closest('[data-j3-motion="reduce"]')) return true;
      if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
      return false;
    };

    const marked = computed(() => new Set<J3GraphNodeId>(props.highlight));
    const isDim = (id: J3GraphNodeId): boolean => marked.value.size > 0 && !marked.value.has(id);

    const safeHeight = computed(() => clampNumber(props.height, MIN_VIEWPORT_HEIGHT, MAX_VIEWPORT_HEIGHT, 400));

    const coords = computed(() =>
      computeGraphCoords({
        nodes: props.nodes,
        groups: props.groups,
        nodePlacements: placement.value.nodes,
        groupPlacements: placement.value.groups,
        dimensions: dimensions.value,
        compact: compact.value,
        fixed: fixed.value,
        custom: custom.value,
        narrow: narrow.value,
        coarse: coarse.value,
      }),
    );

    const regions = computed(() =>
      computeGraphRegions({
        groups: props.groups,
        coords: coords.value,
        groupPlacements: placement.value.groups,
        compact: compact.value,
        fixed: fixed.value,
        custom: custom.value,
      }),
    );

    const edges = computed(() => computeGraphEdges(props.links, coords.value, regions.value));

    const edgeColorCss = (link: J3GraphLink): string | undefined => resolveGraphColor(link.color, viewport.value)?.css;
    const edgeInk = (link: J3GraphLink): string | undefined =>
      isDim(link.from) || isDim(link.to) ? "var(--color-v5-edge)" : edgeColorCss(link);

    const markerColours = computed(() => {
      const base = [
        "var(--color-v5-bright)",
        "var(--color-v5-heading)",
        "var(--color-v5-accent)",
        "var(--color-v5-edge)",
        "var(--color-v5-focus)",
      ];
      const set = new Set<string>(base);
      for (const e of edges.value) {
        const ink = edgeInk(e.link);
        if (ink) set.add(ink);
      }
      return [...set];
    });

    const drawnLegend = computed<J3GraphLegendItem[]>(() => {
      const seen = new Set<string>();
      for (const item of props.legend) {
        if (item.state) seen.add(item.state);
      }
      const derived: J3GraphLegendItem[] = [];
      for (const node of props.nodes) {
        if (node.state && !seen.has(node.state)) {
          seen.add(node.state);
          derived.push({ state: node.state, label: node.state[0].toUpperCase() + node.state.slice(1) });
        }
      }
      return [...props.legend, ...derived];
    });

    function stopComets(): void {
      if (cometRaf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(cometRaf);
      cometRaf = 0;
      cometRuns.clear();
      if (Object.keys(comets.value).length) comets.value = {};
    }

    function stepComets(now: number): void {
      if (!viewport.value || isReduced()) {
        stopComets();
        return;
      }
      const next: Record<string, GraphCometFrame> = {};
      let activeCount = 0;
      const pathNodes = [...viewport.value.querySelectorAll<SVGPathElement>(".j3-graph-edge")];
      for (const [eid, run] of [...cometRuns.entries()]) {
        const pathEl = pathNodes.find((el) => el.dataset.link === eid);
        if (!pathEl || typeof pathEl.getTotalLength !== "function") {
          cometRuns.delete(eid);
          continue;
        }
        const totalLen = pathEl.getTotalLength();
        if (!Number.isFinite(totalLen) || totalLen < 4) continue;
        let dist: number;
        if (run.frozenDist != null) {
          dist = run.frozenDist;
        } else {
          const travelMs = ((totalLen + 24) / COMET_SPEED_PX_PER_SEC) * 1000;
          const cycleMs = travelMs + COMET_PAUSE_MS;
          const elapsed = Math.max(0, now - run.startMs);
          if (run.oneShot && elapsed > travelMs) {
            cometRuns.delete(eid);
            continue;
          }
          const inCycle = run.oneShot ? elapsed : elapsed % cycleMs;
          if (inCycle > travelMs) {
            activeCount += 1;
            continue;
          }
          dist = (inCycle / 1000) * COMET_SPEED_PX_PER_SEC;
        }
        const frame = sampleComet(pathEl, dist, totalLen, run.color);
        if (frame) next[eid] = frame;
        activeCount += 1;
      }
      comets.value = next;
      cometRaf = activeCount > 0 && typeof requestAnimationFrame === "function" ? requestAnimationFrame(stepComets) : 0;
    }

    function startCometLoop(): void {
      if (isReduced() || typeof requestAnimationFrame !== "function") return;
      if (!cometRaf && cometRuns.size) cometRaf = requestAnimationFrame(stepComets);
    }

    function seedLiveComets(): void {
      if (!viewport.value || isReduced()) {
        stopComets();
        return;
      }
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      for (const e of edges.value) {
        const eid = String(e.id);
        if (e.link.pulse && !cometRuns.has(eid)) {
          const color =
            resolveGraphColor(e.link.signalColor, viewport.value)?.css ??
            resolveGraphColor(e.link.color, viewport.value)?.css ??
            "var(--color-v5-accent)";
          cometRuns.set(eid, { startMs: now, color, oneShot: false, frozenDist: null });
        }
      }
      startCometLoop();
    }

    function pulse(linkId: string | number, options?: J3GraphPulseOptions): boolean {
      if (!viewport.value || isReduced()) return false;
      const keyId = String(linkId);
      const edge = edges.value.find((e) => String(e.id) === keyId);
      if (!edge) return false;
      const color =
        resolveGraphColor(options?.color, viewport.value)?.css ??
        resolvePulseKindColor(options?.kind) ??
        resolveGraphColor(edge.link.signalColor, viewport.value)?.css ??
        resolveGraphColor(edge.link.color, viewport.value)?.css ??
        "var(--color-v5-accent)";
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const frozenDist = typeof options?.dist === "number" && Number.isFinite(options.dist) ? options.dist : null;
      cometRuns.set(keyId, {
        startMs: now,
        color,
        oneShot: !options?.loop,
        frozenDist,
      });
      if (frozenDist != null) {
        stepComets(now);
        return true;
      }
      startCometLoop();
      return true;
    }

    function stopMotion(): void {
      for (const a of activeAnimations) a.cancel();
      activeAnimations.clear();
    }

    function animateEl(el: Element, frames: Keyframe[]): void {
      if (typeof el.animate !== "function") return;
      const anim = el.animate(frames, { duration: MOTION_REGULAR_MS, easing: "ease-out" });
      activeAnimations.add(anim);
      anim.onfinish = anim.oncancel = () => activeAnimations.delete(anim);
    }

    function scale(by: number, x?: number, y?: number): void {
      if (!interactive.value) return;
      stopMotion();
      const el = viewport.value;
      if (!el || !Number.isFinite(by) || by <= 0) return;
      const cx = x ?? el.clientWidth / 2;
      const cy = y ?? el.clientHeight / 2;
      const z = clampNumber(zoom.value * by, 0.05, 3, zoom.value);
      dx.value = cx - ((cx - dx.value) * z) / zoom.value;
      dy.value = cy - ((cy - dy.value) * z) / zoom.value;
      zoom.value = z;
    }

    function fitPlane(): void {
      stopMotion();
      const el = viewport.value;
      if (!el || !coords.value.length) return;
      const { clientWidth: w, clientHeight: h } = el;
      if (w <= 44 || h <= 44) return;
      const boxes: { x: number; y: number; w: number; h: number }[] = [...coords.value, ...regions.value];
      for (const t of el.querySelectorAll<SVGGraphicsElement>(".j3-graph-plane svg text, .j3-graph-edge")) {
        if (typeof t.getBBox === "function") {
          try {
            const r = t.getBBox();
            if (Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.width) && Number.isFinite(r.height)) {
              boxes.push({ x: r.x, y: r.y, w: r.width, h: r.height });
            }
          } catch {
            // Detached SVG element in non-layout environments.
          }
        }
      }
      const x = Math.min(...boxes.map((c) => c.x));
      const y = Math.min(...boxes.map((c) => c.y));
      const ww = Math.max(...boxes.map((c) => c.x + c.w)) - x;
      const hh = Math.max(...boxes.map((c) => c.y + c.h)) - y;
      if (![x, y, ww, hh].every(Number.isFinite) || ww <= 0 || hh <= 0) return;
      const inset = custom.value ? 0 : fixed.value && compact.value ? 20 : coarse.value ? 4 : 46;
      const z = Math.min(1, (w - inset) / ww, (h - inset) / hh);
      if (!Number.isFinite(z) || z <= 0) return;
      zoom.value = z;
      fitZoom.value = z;
      dx.value = (w - ww * z) / 2 - x * z;
      dy.value = (h - hh * z) / 2 - y * z;
    }

    function fit(): void {
      if (interactive.value) fitPlane();
    }

    const capture = useGraphDrag();

    function pan(e: PointerEvent): void {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const other = [...pointers.values()].find((pt) => pt !== prev);
      if (other) {
        const nextDist = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        const prevDist = Math.max(1, Math.hypot(prev.x - other.x, prev.y - other.y));
        scale(nextDist / prevDist);
      } else {
        dx.value += e.clientX - prev.x;
        dy.value += e.clientY - prev.y;
      }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    function startPan(e: PointerEvent): void {
      const target = e.target as HTMLElement | null;
      if (e.button !== 0 || target?.closest("button") || !interactive.value) return;
      if (e.pointerType !== "touch") e.preventDefault();
      if (!pressed.size) startView = [dx.value, dy.value, zoom.value];
      pressed.add(e.pointerId);
      const isTouch = e.pointerType === "touch";
      if (!isTouch) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      capture(e, {
        move: isTouch ? undefined : pan,
        restore: () => {
          [dx.value, dy.value, zoom.value] = startView;
          fingers = null;
        },
        finish: () => {
          pointers.delete(e.pointerId);
          pressed.delete(e.pointerId);
          if (!pressed.size) fingers = null;
        },
      });
    }

    function readTouches(e: TouchEvent): { x: number; y: number }[] {
      const el = viewport.value;
      if (!el) return [];
      const r = el.getBoundingClientRect();
      return [...e.touches].map((t) => ({ x: t.clientX - r.left, y: t.clientY - r.top }));
    }

    function touchStart(e: TouchEvent): void {
      fingers = readTouches(e);
      if (fingers.length >= 2 && e.cancelable) e.preventDefault();
    }

    function touchMove(e: TouchEvent): void {
      if (!fingers) return;
      const now = readTouches(e);
      const was = fingers;
      fingers = now;
      if (!e.cancelable) return;
      if (now.length >= 2 && was.length >= 2) {
        e.preventDefault();
        const mid = (pts: { x: number; y: number }[]) => ({ x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 });
        const span = (pts: { x: number; y: number }[]) => Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
        const m0 = mid(was);
        const m1 = mid(now);
        dx.value += m1.x - m0.x;
        dy.value += m1.y - m0.y;
        scale(span(now) / span(was), m1.x, m1.y);
      } else if (now.length === 1 && was.length === 1 && zoomed.value) {
        e.preventDefault();
        dx.value += now[0].x - was[0].x;
        dy.value += now[0].y - was[0].y;
      }
    }

    function touchEnd(e: TouchEvent): void {
      fingers = pressed.size && e.touches.length ? readTouches(e) : null;
    }

    function regionInks(): void {
      const next: Record<string, ResolvedRegionColor> = {};
      for (const g of props.groups) {
        if (!g.color) continue;
        const gid = String(graphKey(g));
        const prior = inks.value[gid];
        if (prior && prior.source === g.color) {
          next[gid] = prior;
          continue;
        }
        const resolved = resolveRegionColor(g.color, viewport.value);
        if (!resolved) continue;
        if (resolved.lightened && config.value.dev && !logged.has(g.color)) {
          logged.add(g.color);
          console.info(
            `J3Graph: region ${gid} colour ${g.color} lightened to ${resolved.frame} (frame 3:1) and ${resolved.ink} (label 4.5:1) on black`,
          );
        }
        next[gid] = resolved;
      }
      if (JSON.stringify(next) !== JSON.stringify(inks.value)) inks.value = next;
    }

    regionInks();

    function focusNode(i: number): void {
      const c = coords.value[i];
      if (!c || !viewport.value) return;
      cursor.value = i;
      const r = viewport.value.getBoundingClientRect();
      const target = viewport.value.querySelectorAll<HTMLButtonElement>(".j3-node-chip")[i];
      if (!target) return;
      const t = target.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && (t.left < r.left || t.right > r.right || t.top < r.top || t.bottom > r.bottom)) {
        dx.value = r.width / 2 - (c.x + c.w / 2) * zoom.value;
        dy.value = r.height / 2 - (c.y + c.h / 2) * zoom.value;
      }
      target.focus({ preventScroll: true });
    }

    function onNodeKeydown(e: KeyboardEvent, index: number): void {
      const count = props.nodes.length;
      if (!count) return;
      if (e.key === "Escape") {
        if (hoveredEdge.value !== null) {
          e.preventDefault();
          hoveredEdge.value = null;
        }
        return;
      }
      const nextMap: Record<string, number> = {
        ArrowDown: index + 1,
        ArrowUp: index - 1,
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: count - 1,
      };
      if (!Object.hasOwn(nextMap, e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      focusNode((nextMap[e.key] + count) % count);
    }

    const geometrySig = (items: readonly (J3GraphNode | J3GraphGroup)[]) =>
      items.map((v) => {
        const g = v as J3GraphGroup;
        const n = v as J3GraphNode;
        return [graphKey(v), v.x, v.y, v.width, g.height, g.parent, n.group, g.nodes];
      });
    const structureSig = (): string => JSON.stringify([props.density, geometrySig(props.nodes), geometrySig(props.groups)]);

    function snapshot(): Map<Element, SnapshotEntry> {
      const el = viewport.value;
      const map = new Map<Element, SnapshotEntry>();
      if (!el) return map;
      for (const n of el.querySelectorAll(".j3-node-chip, .j3-graph-region, .j3-graph-edge, svg text")) {
        const htmlEl = n as HTMLElement;
        map.set(n, {
          left: htmlEl.offsetLeft ?? 0,
          top: htmlEl.offsetTop ?? 0,
          w: htmlEl.offsetWidth ?? 0,
          h: htmlEl.offsetHeight ?? 0,
          d: n.getAttribute("d"),
          x: n.getAttribute("x"),
          y: n.getAttribute("y"),
        });
      }
      return map;
    }

    function flip(before: Map<Element, SnapshotEntry> | null, prevPlaneTransform: string): void {
      stopMotion();
      if (!before || isReduced() || !viewport.value) return;
      const layer = viewport.value.firstElementChild as HTMLElement | null;
      if (layer && prevPlaneTransform !== layer.style.transform) {
        animateEl(layer, [{ transform: prevPlaneTransform }, { transform: layer.style.transform }]);
      }
      for (const [el, old] of before) {
        if (!el.isConnected) continue;
        if (old.d) {
          const d = el.getAttribute("d");
          if (!d || old.d === d) continue;
          const a = old.d.slice(1).split(" L");
          const b = d.slice(1).split(" L");
          const len = Math.max(a.length, b.length);
          if (len < 2) continue;
          const makePath = (pts: string[]) =>
            `path("M${Array.from({ length: len }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (len - 1))]).join(" L")}")`;
          animateEl(el, [{ d: makePath(a) }, { d: makePath(b) }]);
        } else if (el.localName === "text") {
          const ox = Number(old.x) - Number(el.getAttribute("x"));
          const oy = Number(old.y) - Number(el.getAttribute("y"));
          if (Number.isFinite(ox) && Number.isFinite(oy) && (ox || oy)) {
            animateEl(el, [{ transform: `translate(${ox}px,${oy}px)` }, { transform: "none" }]);
          }
        } else {
          const htmlEl = el as HTMLElement;
          const ox = old.left - htmlEl.offsetLeft;
          const oy = old.top - htmlEl.offsetTop;
          const w = htmlEl.offsetWidth;
          const h = htmlEl.offsetHeight;
          if (!w || !h || (!ox && !oy && old.w === w && old.h === h)) continue;
          const center = el.classList.contains("j3-node-chip") ? "translate(-50%,-50%)" : "";
          animateEl(el, [
            { transformOrigin: "0 0", transform: `translate(${ox}px,${oy}px) scale(${old.w / w},${old.h / h}) ${center}` },
            { transformOrigin: "0 0", transform: `translate(0px,0px) scale(1,1) ${center}` },
          ]);
        }
      }
    }

    function reportRoutes(): void {
      const drawn = new Set<J3GraphLink>(edges.value.map((e) => e.link));
      const missing: (string | number)[] = [];
      for (let i = 0; i < props.links.length; i += 1) {
        const l = props.links[i];
        if (!drawn.has(l)) missing.push(l.id ?? i);
      }
      const sig = JSON.stringify(missing);
      if (sig !== failedSignature) {
        failedSignature = sig;
        if (missing.length) emit("route-failed", missing);
      }
    }

    function mapPlacements(
      items: readonly J3GraphLayoutPlacement[] | undefined,
      source: readonly (J3GraphNode | J3GraphGroup)[],
    ): Map<J3GraphNodeId, J3GraphLayoutPlacement> {
      const out = new Map<J3GraphNodeId, J3GraphLayoutPlacement>();
      if (!items) return out;
      for (let i = 0; i < items.length; i += 1) {
        const v = items[i];
        if (!v) continue;
        const id = v.id ?? (source[i] ? graphKey(source[i]) : undefined);
        if (id !== undefined) out.set(id, v);
      }
      return out;
    }

    async function measure(): Promise<void> {
      scheduled = false;
      const el = viewport.value;
      if (!el) return;
      const width = el.clientWidth;
      const height = el.clientHeight;
      const bodies = [...el.querySelectorAll<HTMLElement>(".j3-node-chip-body")];
      const sizes = bodies.map((n) => n.offsetHeight);
      const sig = JSON.stringify([width, height, sizes, structureSig()]);
      if (sig === previousSignature && lastLayout === props.layout) return;
      previousSignature = sig;
      lastLayout = props.layout;
      if (!width || !height) return;

      const first = priorSnapshot;
      const planeTransform = (el.firstElementChild as HTMLElement | null)?.style.transform ?? "";
      let nextPlacement = {
        nodes: new Map<J3GraphNodeId, J3GraphLayoutPlacement>(),
        groups: new Map<J3GraphNodeId, J3GraphLayoutPlacement>(),
      };

      if (typeof props.layout === "function") {
        const heights = new Map<J3GraphNodeId, number>(props.nodes.map((n, i) => [graphKey(n), sizes[i]]));
        try {
          const plan =
            props.layout({
              width,
              height,
              nodes: props.nodes,
              groups: props.groups,
              measure: (id) => heights.get(id),
            }) ?? {};
          nextPlacement = {
            nodes: mapPlacements(plan.nodes, props.nodes),
            groups: mapPlacements(plan.groups, props.groups),
          };
        } catch (error) {
          corrections = 0;
          emit("layout-error", error);
          if (serial > 0) return;
        }
      }

      const ticket = ++serial;
      narrow.value = width < 490;
      dimensions.value = sizes;
      placement.value = nextPlacement;
      await nextTick();
      if (!viewport.value || ticket !== serial) return;
      if (bodies.some((b, i) => b.offsetHeight !== sizes[i]) && corrections++ < 3) {
        scheduleMeasure();
        return;
      }
      corrections = 0;
      fitPlane();
      await nextTick();
      if (!viewport.value || ticket !== serial) return;
      priorSnapshot = snapshot();
      if (ready) flip(first, planeTransform);
      ready = true;
      reportRoutes();
      seedLiveComets();
    }

    function scheduleMeasure(): void {
      if (!scheduled) {
        scheduled = true;
        void nextTick(measure);
      }
    }

    function observe(): void {
      if (!viewport.value || !resizer) return;
      resizer.disconnect();
      resizer.observe(viewport.value);
      viewport.value.querySelectorAll(".j3-node-chip-body").forEach((n) => resizer?.observe(n));
      scheduleMeasure();
    }

    const onReducedMotionChange = (): void => {
      mediaReduced.value = Boolean(reducedMql?.matches);
      if (isReduced()) stopComets();
      else seedLiveComets();
    };

    const onCoarseChange = (): void => {
      coarse.value = Boolean(coarseMql?.matches);
    };

    onMounted(() => {
      if (typeof matchMedia === "function") {
        reducedMql = matchMedia("(prefers-reduced-motion: reduce)");
        mediaReduced.value = reducedMql.matches;
        reducedMql.addEventListener?.("change", onReducedMotionChange);
        coarseMql = matchMedia("(pointer: coarse)");
        coarse.value = coarseMql.matches;
        coarseMql.addEventListener?.("change", onCoarseChange);
      }
      if (typeof ResizeObserver === "function") {
        resizer = new ResizeObserver(scheduleMeasure);
        observe();
      } else {
        scheduleMeasure();
      }
      regionInks();
      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(scheduleMeasure);
      }
      void nextTick(() => {
        reportRoutes();
        seedLiveComets();
      });
    });

    onUnmounted(() => {
      resizer?.disconnect();
      resizer = null;
      reducedMql?.removeEventListener?.("change", onReducedMotionChange);
      coarseMql?.removeEventListener?.("change", onCoarseChange);
      stopMotion();
      stopComets();
    });

    watch(
      [structureSig, () => props.layout],
      () => {
        if (cursor.value >= props.nodes.length) cursor.value = 0;
        observe();
      },
      { flush: "post" },
    );

    watch(() => JSON.stringify(props.groups.map((g) => [graphKey(g), g.color])), regionInks, { flush: "post" });

    watch(
      () => JSON.stringify(props.links.map((l) => [l.id, l.from, l.to, l.pulse])),
      () => {
        if (ready && !scheduled) reportRoutes();
        if (isReduced()) stopComets();
        else seedLiveComets();
      },
      { flush: "post" },
    );

    watch(
      () => config.value.motion,
      () => {
        if (isReduced()) stopComets();
        else seedLiveComets();
      },
      { flush: "post" },
    );

    watch(interactive, (enabled) => {
      pointers.clear();
      pressed.clear();
      fingers = null;
      if (!enabled) void nextTick(fitPlane);
    });

    function onShortcut(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        if (hoveredEdge.value !== null) {
          hoveredEdge.value = null;
        }
        return;
      }
      if (!interactive.value) return;
      const target = e.target as HTMLElement | null;
      if (
        e.key?.toLowerCase() === "f" &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !target?.closest("input, textarea, select, [contenteditable=true]")
      ) {
        e.preventDefault();
        stopMotion();
        fit();
      }
    }

    const zoomIn = (): void => scale(1.25);
    const zoomOut = (): void => scale(0.8);

    expose({
      fit,
      focus: focusNode,
      pulse,
      zoom: readonly(zoom),
      zoomIn,
      zoomOut,
    } satisfies J3GraphMethods & { zoom: Readonly<typeof zoom> });

    function renderLegend(): VNodeChild {
      const items = drawnLegend.value;
      if (!items.length) return null;
      const customLegend = slots.legend?.({ items } satisfies J3GraphLegendSlotProps) as VNode[] | undefined;
      if (customLegend && !customLegend.some((v) => v.type !== Comment)) return null;
      return h(
        "div",
        { class: "j3-graph-legend" },
        customLegend ??
          items.map((item) => {
            const swatchColor = resolveGraphColor(item.color, viewport.value)?.css;
            if (swatchColor) {
              return h("span", { class: "j3-graph-key" }, [
                h("i", { "aria-hidden": "true", style: { borderTopColor: swatchColor } }),
                graphLabel(item),
              ]);
            }
            const itemLabel = graphLabel(item);
            return h(J3Status, {
              state: (item.state || "unknown") as J3StatusState,
              ...(itemLabel ? { label: itemLabel } : {}),
              ...(props.selectable !== undefined ? { selectable: props.selectable } : {}),
            });
          }),
      );
    }

    return () => {
      const viewportHeight =
        !fixed.value && narrow.value && props.nodes.length <= 4
          ? Math.max(safeHeight.value, props.nodes.length * 184 + 76)
          : safeHeight.value;
      const activeEdge = hoveredEdge.value !== null ? edges.value.find((e) => e.id === hoveredEdge.value) : undefined;
      const reducedNow = isReduced();
      const palette = markerColours.value;

      const touchListeners = interactive.value
        ? {
            onTouchstart: touchStart,
            onTouchmove: touchMove,
            onTouchend: touchEnd,
            onTouchcancel: touchEnd,
          }
        : {};

      return h(
        "div",
        {
          class: "j3-stack j3-graph-root",
          "data-j3-cmp": "J3Graph",
          "data-j3-selectable": String(selectable.value),
          onKeydown: onShortcut,
        },
        [
          interactive.value && props.controls !== "external"
            ? h("div", { class: "j3-graph-controls" }, [
                h(J3Button, {
                  class: "j3-graph-zoom-out",
                  icon: "minus",
                  variant: "tertiary",
                  "aria-label": "Zoom out",
                  selectable: props.selectable,
                  onClick: zoomOut,
                }),
                h("output", { class: "j3-graph-zoom-output", "aria-label": "Zoom" }, `${Math.round(zoom.value * 100)}%`),
                h(J3Button, {
                  class: "j3-graph-zoom-in",
                  icon: "plus",
                  variant: "tertiary",
                  "aria-label": "Zoom in",
                  selectable: props.selectable,
                  onClick: zoomIn,
                }),
                h(
                  J3Button,
                  {
                    class: "j3-graph-fit",
                    selectable: props.selectable,
                    onClick: fit,
                  },
                  { default: () => "Fit to view" },
                ),
              ])
            : null,
          h(
            "div",
            {
              ref: viewport,
              class: [
                "j3-graph",
                {
                  "j3-graph--compact": compact.value,
                  "j3-graph--fixed": fixed.value,
                  "j3-graph--static": !interactive.value,
                  "j3-graph--zoomed": zoomed.value,
                },
              ],
              role: "group",
              "aria-label": props.label || "Graph",
              style: { height: `${viewportHeight}px` },
              onPointerdown: startPan,
              onWheel: (e: WheelEvent) => {
                if (e.ctrlKey && interactive.value) {
                  e.preventDefault();
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  scale(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top);
                }
              },
              ...touchListeners,
            },
            h(
              "div",
              {
                class: "j3-graph-plane",
                style: { transform: `translate(${dx.value}px,${dy.value}px) scale(${zoom.value})` },
              },
              [
                ...regions.value.map(({ group, id: gid, x, y, w, h: rh }) => {
                  const ink = inks.value[String(gid)];
                  return h(
                    "div",
                    {
                      key: `region-${String(gid)}`,
                      class: ["j3-graph-region", { "j3-graph-region--has-color": Boolean(ink) }],
                      "data-group": String(gid),
                      style: {
                        left: `${x}px`,
                        top: `${y}px`,
                        width: `${w}px`,
                        height: `${rh}px`,
                        "--_j3-region-frame": ink?.frame,
                        "--_j3-region-ink": ink?.ink,
                      },
                    },
                    h("span", null, graphLabel(group)),
                  );
                }),
                h(
                  "svg",
                  {
                    class: "j3-graph-svg",
                    width: 1,
                    height: 1,
                    overflow: "visible",
                    "data-comet-speed": COMET_SPEED_PX_PER_SEC,
                  },
                  [
                    h(
                      "defs",
                      null,
                      palette.map((c, j) =>
                        h(
                          "marker",
                          {
                            id: `${uid}-${j}`,
                            viewBox: "0 0 8 8",
                            refX: 8,
                            refY: 4,
                            markerWidth: 8,
                            markerHeight: 8,
                            orient: "auto",
                            markerUnits: "userSpaceOnUse",
                          },
                          h("path", { d: "M0 0.5 L8 4 L0 7.5 L2.2 4 Z", fill: c }),
                        ),
                      ),
                    ),
                    ...edges.value.map((e) => {
                      const hot = hoveredEdge.value === e.id;
                      const isLive = Boolean(e.link.pulse);
                      const dimEdge = isDim(e.link.from) || isDim(e.link.to);
                      const resolvedInk = edgeInk(e.link);
                      const baseStroke = hot
                        ? "var(--color-v5-heading)"
                        : isLive && reducedNow
                          ? "var(--color-v5-bright)"
                          : resolvedInk || "var(--color-v5-edge)";
                      const headColor = hot ? "var(--color-v5-heading)" : resolvedInk || "var(--color-v5-bright)";
                      const markerIndex = Math.max(0, palette.indexOf(headColor));
                      const comet = reducedNow ? undefined : comets.value[String(e.id)];

                      return h(
                        "g",
                        {
                          key: String(e.id),
                          class: [
                            "j3-graph-edge-group",
                            {
                              "j3-graph-edge-group--hot": hot,
                              "j3-graph-edge-group--live": isLive,
                            },
                          ],
                          tabindex: 0,
                          role: "img",
                          "aria-label": `${String(e.link.from)} to ${String(e.link.to)}${e.link.label ? ` · ${e.link.label}` : ""}`,
                          onMouseenter: () => {
                            hoveredEdge.value = e.id;
                          },
                          onMouseleave: () => {
                            if (hoveredEdge.value === e.id) hoveredEdge.value = null;
                          },
                          onFocus: () => {
                            hoveredEdge.value = e.id;
                          },
                          onBlur: () => {
                            if (hoveredEdge.value === e.id) hoveredEdge.value = null;
                          },
                        },
                        [
                          h("path", {
                            d: e.path,
                            fill: "none",
                            stroke: "transparent",
                            "stroke-width": 12,
                            class: "j3-graph-edge-hit",
                          }),
                          h("path", {
                            d: e.path,
                            class: "j3-graph-edge",
                            "data-link": String(e.id),
                            "data-pts": JSON.stringify(e.pts),
                            fill: "none",
                            stroke: baseStroke,
                            "stroke-width": hot ? 2 : 1.5,
                            "stroke-linecap": "round",
                            "stroke-linejoin": "round",
                            "marker-end": `url(#${uid}-${markerIndex})`,
                          }),
                          comet
                            ? h("g", { class: "j3-graph-comet", "data-link": String(e.id), "aria-hidden": "true" }, [
                                ...comet.segs.map((s, si) =>
                                  h("line", {
                                    key: si,
                                    x1: s.x1,
                                    y1: s.y1,
                                    x2: s.x2,
                                    y2: s.y2,
                                    stroke: comet.color,
                                    "stroke-width": s.w,
                                    "stroke-opacity": s.o,
                                    "stroke-linecap": "round",
                                  }),
                                ),
                                h("circle", {
                                  cx: comet.hx,
                                  cy: comet.hy,
                                  r: comet.hr,
                                  fill: comet.color,
                                  "fill-opacity": +(comet.o * 0.42).toFixed(2),
                                }),
                                h("circle", {
                                  cx: comet.hx,
                                  cy: comet.hy,
                                  r: comet.r,
                                  fill: "var(--color-v5-heading)",
                                  "fill-opacity": comet.o,
                                }),
                              ])
                            : null,
                          e.link.label
                            ? h("g", { class: "j3-graph-edge-label" }, [
                                h("rect", {
                                  class: "j3-graph-edge-pill",
                                  x: e.x - e.lw / 2,
                                  y: e.y - e.lh / 2,
                                  width: e.lw,
                                  height: e.lh,
                                  rx: 3,
                                  fill: "var(--color-v5-canvas)",
                                  stroke: hot ? "var(--color-v5-accent)" : "var(--color-v5-data-rule)",
                                  "stroke-width": 1,
                                }),
                                h(
                                  "text",
                                  {
                                    x: e.x,
                                    y: e.y + 4,
                                    "text-anchor": "middle",
                                    fill: hot
                                      ? "var(--color-v5-heading)"
                                      : dimEdge
                                        ? "var(--color-v5-edge)"
                                        : "var(--color-v5-bright)",
                                  },
                                  e.link.label,
                                ),
                              ])
                            : null,
                        ],
                      );
                    }),
                  ],
                ),
                ...coords.value.map(({ node, id: nid, x, y, w, h: nh }, i) => {
                  const edgeHot = Boolean(activeEdge && (activeEdge.link.from === nid || activeEdge.link.to === nid));
                  const forwardedSlots: Record<string, () => VNodeChild> = {};
                  for (const slotName of NODE_SLOT_NAMES) {
                    const slotFn = slots[slotName];
                    if (slotFn) forwardedSlots[slotName] = () => slotFn({ node } satisfies J3GraphSlotProps) as VNodeChild;
                  }
                  return h(
                    J3NodeChip,
                    {
                      key: String(nid),
                      density: props.density,
                      label: node.title || graphLabel(node),
                      title: node.title,
                      role: node.role,
                      state: node.state,
                      time: node.time,
                      model: node.model,
                      meta: node.meta,
                      counts: node.counts,
                      color: node.color,
                      selected: nid === props.modelValue,
                      selectable: props.selectable,
                      class: [
                        node.class,
                        {
                          "j3-node-chip--dim": isDim(nid),
                          "j3-node-chip--edge-hot": edgeHot,
                        },
                      ],
                      tabindex: i === cursor.value ? 0 : -1,
                      style: {
                        left: `${x + w / 2}px`,
                        top: `${y + nh / 2}px`,
                        "--_j3-node-width": `${w}px`,
                        "--_j3-node-hit": `${45 / zoom.value}px`,
                      },
                      onMouseenter: () => emit("hover", nid),
                      onMouseleave: () => emit("hover", null),
                      onFocus: () => emit("hover", nid),
                      onBlur: () => emit("hover", null),
                      onKeydown: (e: KeyboardEvent) => onNodeKeydown(e, i),
                      onSelect: () => {
                        cursor.value = i;
                        emit("update:modelValue", nid);
                        emit("select", node);
                      },
                    },
                    forwardedSlots,
                  );
                }),
              ],
            ),
          ),
          renderLegend(),
        ],
      );
    };
  },
});
</script>
