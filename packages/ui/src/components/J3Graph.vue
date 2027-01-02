<script lang="ts">
import {
  Comment,
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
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
  compactArray,
  computeGraphCoords,
  computeGraphEdges,
  computeGraphRegions,
  graphKey,
  graphLabel,
  resolveGraphColor,
  resolvePulseKindColor,
  resolveRegionColor,
  sampleComet,
  typedIdKey,
  useGraphDrag,
  type GraphCometFrame,
  type ResolvedRegionColor,
  type RoutedGraphEdge,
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
const READABLE_ZOOM_THRESHOLD = 0.65;
const READABLE_ZOOM_TARGET = 0.8;

export default /* @__PURE__ */ defineComponent({
  name: "J3Graph",
  props: {
    nodes: { type: Array as PropType<readonly J3GraphNode[]>, default: undefined },
    links: { type: Array as PropType<readonly J3GraphLink[]>, default: undefined },
    groups: { type: Array as PropType<readonly J3GraphGroup[]>, default: undefined },
    legend: { type: Array as PropType<readonly J3GraphLegendItem[]>, default: undefined },
    modelValue: { type: [String, Number] as PropType<J3GraphNodeId>, default: undefined },
    height: { type: Number, default: 400 },
    label: { type: String, default: undefined },
    density: { type: String as PropType<J3GraphDensity>, default: "default" },
    layout: { type: [String, Function] as PropType<J3GraphLayout>, default: "auto" },
    highlight: { type: Array as PropType<readonly J3GraphNodeId[]>, default: undefined },
    controls: { type: [Boolean, String] as PropType<J3GraphControls>, default: true },
    fleetLimit: { type: Number, default: 3 },
    phoneList: { type: Boolean as PropType<boolean | undefined>, default: undefined },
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
    const labelSizes = shallowRef<ReadonlyMap<string, readonly [number, number]>>(new Map());
    const observedLabels = new Set<SVGTextElement>();
    const hoveredEdge = ref<string | null>(null);
    const focusedEdge = ref<string | null>(null);
    const comets = ref<Record<string, GraphCometFrame>>({});
    const inks = ref<Record<string, ResolvedRegionColor>>({});
    const mounted = ref(false);
    const settled = ref(false);
    const expandedFleets = ref<Record<string, boolean>>({});
    const mediaReduced = ref(false);
    const ancestorReduced = ref(false);
    const uid = useId();

    const pointers = new Map<number, { x: number; y: number }>();
    const pressed = new Set<number>();
    const liveCometRuns = new Map<string, CometRun>();
    const explicitCometRuns = new Map<string, CometRun>();
    const logged = new Set<string>();
    const activeAnimations = new Set<Animation>();

    let cometRaf = 0;
    let resizer: ResizeObserver | null = null;
    let labelResizer: ResizeObserver | null = null;
    let ancestorMotionObserver: MutationObserver | null = null;
    let reducedMql: MediaQueryList | null = null;
    let coarseMql: MediaQueryList | null = null;
    let ready = false;
    let unmounted = false;
    let previousSignature = "";
    let lastLayout: J3GraphLayout | undefined;
    let lastDensity: J3GraphDensity | undefined;
    let lastViewportWidth = 0;
    let lastViewportHeight = 0;
    let forceFit = true;
    let previousNodeIds = new Set<J3GraphNodeId>();
    let scheduled = false;
    let serial = 0;
    let layoutEpoch = 0;
    let failedSignature = "";
    let priorSnapshot: Map<Element, SnapshotEntry> | null = null;
    let corrections = 0;
    let startView: [number, number, number] = [0, 0, 1];
    let fingers: { x: number; y: number }[] | null = null;

    const safeNodes = computed(() => compactArray(props.nodes));
    const safeLinks = computed(() => compactArray(props.links));
    const safeGroups = computed(() => compactArray(props.groups));
    const safeLegend = computed(() => compactArray(props.legend));
    const safeHighlight = computed(() => compactArray(props.highlight));

    const compact = computed(() => props.density === "compact");
    const custom = computed(() => typeof props.layout === "function");
    const fixed = computed(() => props.layout === "fixed" || custom.value);
    const interactive = computed(() => props.controls === true || props.controls === "external");
    const zoomed = computed(() => zoom.value > fitZoom.value * 1.001);
    const safeFleetLimit = computed(() => Math.max(1, Math.floor(clampNumber(props.fleetLimit, 1, 100, 3))));
    const hasFleet = computed(() => safeNodes.value.some((n) => compactArray(n.children).length > 0));
    const usePhoneList = computed(() => narrow.value && (props.phoneList === true || (props.phoneList !== false && hasFleet.value)));

    const parentOfChild = computed(() => {
      const map = new Map<J3GraphNodeId, J3GraphNodeId>();
      for (const node of safeNodes.value) {
        if (!Array.isArray(node.children)) continue;
        const pid = graphKey(node);
        for (const child of compactArray(node.children)) {
          map.set(graphKey(child), pid);
        }
      }
      return map;
    });

    function toggleFleet(nidKey: string): void {
      expandedFleets.value = {
        ...expandedFleets.value,
        [nidKey]: !expandedFleets.value[nidKey],
      };
      void nextTick(() => {
        if (ready && !usePhoneList.value) fitPlane();
      });
    }

    const placement = shallowRef<{
      nodes: Map<J3GraphNodeId, J3GraphLayoutPlacement>;
      groups: Map<J3GraphNodeId, J3GraphLayoutPlacement>;
    }>({
      nodes: new Map(),
      groups: new Map(),
    });

    const isReduced = (): boolean => {
      if (config.value.motion === "reduce" || mediaReduced.value || ancestorReduced.value) return true;
      if (!mounted.value) return false;
      if (viewport.value?.closest('[data-j3-motion="reduce"]')) return true;
      if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
      return false;
    };

    const marked = computed(() => new Set<J3GraphNodeId>(safeHighlight.value));
    const isDim = (id: J3GraphNodeId): boolean => marked.value.size > 0 && !marked.value.has(id);

    const safeHeight = computed(() => clampNumber(props.height, MIN_VIEWPORT_HEIGHT, MAX_VIEWPORT_HEIGHT, 400));

    const coords = computed(() =>
      computeGraphCoords({
        nodes: safeNodes.value,
        groups: safeGroups.value,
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
        groups: safeGroups.value,
        coords: coords.value,
        groupPlacements: placement.value.groups,
        compact: compact.value,
        fixed: fixed.value,
        custom: custom.value,
      }),
    );

    const edges = computed(() => computeGraphEdges(safeLinks.value, coords.value, regions.value, labelSizes.value));

    const selectedEdgeKeys = computed(() => {
      const rawSel = props.modelValue;
      const keys = new Set<string>();
      if (rawSel === undefined || rawSel === null) return keys;
      const sel = parentOfChild.value.get(rawSel) ?? rawSel;
      const list = edges.value;
      const hasTrunk = list.some((e) => e.trunk);
      const incoming = new Map<J3GraphNodeId, RoutedGraphEdge[]>();
      for (const e of list) {
        const arr = incoming.get(e.link.to);
        if (arr) arr.push(e);
        else incoming.set(e.link.to, [e]);
      }
      const visited = new Set<J3GraphNodeId>([sel]);
      const queue: J3GraphNodeId[] = [sel];
      while (queue.length) {
        const cur = queue.shift()!;
        for (const e of incoming.get(cur) ?? []) {
          keys.add(typedIdKey(e.id));
          if (!visited.has(e.link.from)) {
            visited.add(e.link.from);
            queue.push(e.link.from);
          }
        }
      }
      if (hasTrunk) {
        for (const e of list) {
          if (e.trunk && e.link.from === sel) keys.add(typedIdKey(e.id));
        }
      }
      return keys;
    });

    function measureLabels(): void {
      const sizes = new Map<string, readonly [number, number]>();
      for (const text of observedLabels) {
        if (!text.textContent || typeof text.getBBox !== "function") continue;
        try {
          const { x, y, width, height } = text.getBBox();
          if (width <= 0 || height <= 0 || ![x, y, width, height].every(Number.isFinite)) continue;
          const left = x - text.x.baseVal.getItem(0).value;
          const top = y - (text.y.baseVal.getItem(0).value - 4);
          // Keep the existing anchor and baseline. Allow padding on both sides of the ink.
          sizes.set(text.textContent, [
            Math.ceil(2 * Math.max(-left, left + width) + 14),
            Math.ceil(2 * Math.max(-top, top + height) + 4),
          ]);
        } catch {
          // Hidden SVG or a non-layout environment can only use the initial estimate.
        }
      }
      const previous = labelSizes.value;
      if (sizes.size !== previous.size || [...sizes].some(([label, [w, h]]) => {
        const old = previous.get(label);
        return old?.[0] !== w || old?.[1] !== h;
      })) {
        labelSizes.value = sizes;
      }
    }

    function observeLabels(): void {
      if (!viewport.value) return;
      const labels = new Set(viewport.value.querySelectorAll<SVGTextElement>(".j3-graph-edge-label text"));
      for (const text of observedLabels) {
        if (labels.has(text)) continue;
        labelResizer?.unobserve(text);
        observedLabels.delete(text);
      }
      for (const text of labels) {
        if (observedLabels.has(text)) continue;
        observedLabels.add(text);
        labelResizer?.observe(text);
      }
      measureLabels();
    }

    watch(edges, observeLabels, { flush: "post" });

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
      for (const item of safeLegend.value) {
        if (item.state) seen.add(item.state);
      }
      const derived: J3GraphLegendItem[] = [];
      const addNodeState = (node: J3GraphNode): void => {
        if (node.state && !seen.has(node.state)) {
          seen.add(node.state);
          derived.push({ state: node.state, label: node.state[0].toUpperCase() + node.state.slice(1) });
        }
      };
      for (const node of safeNodes.value) {
        addNodeState(node);
        if (Array.isArray(node.children)) {
          for (const child of compactArray(node.children)) addNodeState(child);
        }
      }
      return [...safeLegend.value, ...derived];
    });

    function cancelCometRaf(): void {
      if (cometRaf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(cometRaf);
      cometRaf = 0;
    }

    function hasAnimatedComets(): boolean {
      for (const run of explicitCometRuns.values()) {
        if (run.frozenDist == null) return true;
      }
      return liveCometRuns.size > 0;
    }

    function stopComets(): void {
      cancelCometRaf();
      liveCometRuns.clear();
      explicitCometRuns.clear();
      if (Object.keys(comets.value).length) comets.value = {};
    }

    function renderComets(now: number): void {
      if (!viewport.value || isReduced() || unmounted) {
        stopComets();
        return;
      }
      const next: Record<string, GraphCometFrame> = {};
      const pathByKey = new Map<string, SVGPathElement>();
      for (const el of viewport.value.querySelectorAll<SVGPathElement>(".j3-graph-edge")) {
        const k = el.dataset.linkKey;
        if (k) pathByKey.set(k, el);
      }
      const allKeys = new Set<string>([...liveCometRuns.keys(), ...explicitCometRuns.keys()]);
      for (const eidKey of allKeys) {
        const isExplicit = explicitCometRuns.has(eidKey);
        const run = isExplicit ? explicitCometRuns.get(eidKey)! : liveCometRuns.get(eidKey)!;
        const pathEl = pathByKey.get(eidKey);
        if (!pathEl || typeof pathEl.getTotalLength !== "function") {
          if (isExplicit) explicitCometRuns.delete(eidKey);
          else liveCometRuns.delete(eidKey);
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
            explicitCometRuns.delete(eidKey);
            continue;
          }
          const inCycle = run.oneShot ? elapsed : elapsed % cycleMs;
          if (inCycle > travelMs) continue;
          dist = (inCycle / 1000) * COMET_SPEED_PX_PER_SEC;
        }
        const frame = sampleComet(pathEl, dist, totalLen, run.color);
        if (frame) next[eidKey] = frame;
      }
      comets.value = next;
    }

    function onCometFrame(now: number): void {
      cometRaf = 0;
      renderComets(now);
      ensureCometRaf();
    }

    function ensureCometRaf(): void {
      if (unmounted || !viewport.value || isReduced() || typeof requestAnimationFrame !== "function") {
        cancelCometRaf();
        return;
      }
      if (!hasAnimatedComets()) {
        cancelCometRaf();
        return;
      }
      if (!cometRaf) {
        cometRaf = requestAnimationFrame(onCometFrame);
      }
    }

    function reconcileLiveComets(): void {
      if (!viewport.value || isReduced() || unmounted) {
        stopComets();
        return;
      }
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const validKeys = new Set<string>();
      const liveKeys = new Set<string>();
      let removed = false;

      for (const e of edges.value) {
        const eidKey = typedIdKey(e.id);
        validKeys.add(eidKey);
        if (e.link.pulse) {
          liveKeys.add(eidKey);
          const color =
            resolveGraphColor(e.link.signalColor, viewport.value)?.css ??
            resolveGraphColor(e.link.color, viewport.value)?.css ??
            "var(--color-v5-accent)";
          const existing = liveCometRuns.get(eidKey);
          if (existing) {
            existing.color = color;
          } else {
            liveCometRuns.set(eidKey, { startMs: now, color, oneShot: false, frozenDist: null });
          }
        }
      }

      for (const eidKey of [...liveCometRuns.keys()]) {
        if (!liveKeys.has(eidKey)) {
          liveCometRuns.delete(eidKey);
          removed = true;
        }
      }
      for (const eidKey of [...explicitCometRuns.keys()]) {
        if (!validKeys.has(eidKey)) {
          explicitCometRuns.delete(eidKey);
          removed = true;
        }
      }

      if (removed || (!liveCometRuns.size && !explicitCometRuns.size)) {
        renderComets(now);
      }
      ensureCometRaf();
    }

    function pulse(linkId: string | number, options?: J3GraphPulseOptions): boolean {
      if (!viewport.value || isReduced() || usePhoneList.value || unmounted) return false;
      const edge = edges.value.find((e) => e.id === linkId);
      if (!edge) return false;
      const eidKey = typedIdKey(edge.id);
      const color =
        resolveGraphColor(options?.color, viewport.value)?.css ??
        resolvePulseKindColor(options?.kind) ??
        resolveGraphColor(edge.link.signalColor, viewport.value)?.css ??
        resolveGraphColor(edge.link.color, viewport.value)?.css ??
        "var(--color-v5-accent)";
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const frozenDist = typeof options?.dist === "number" && Number.isFinite(options.dist) ? options.dist : null;
      explicitCometRuns.set(eidKey, {
        startMs: now,
        color,
        oneShot: !options?.loop,
        frozenDist,
      });
      if (frozenDist != null) {
        renderComets(now);
        ensureCometRaf();
        return true;
      }
      ensureCometRaf();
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
      anim.finished?.catch(() => {});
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

    function pickInitialFocus(): (typeof coords.value)[number] | undefined {
      const list = coords.value;
      if (!list.length) return undefined;
      const incoming = new Set<J3GraphNodeId>();
      const outgoing = new Set<J3GraphNodeId>();
      for (const e of edges.value) {
        if (e.link.from !== e.link.to) {
          outgoing.add(e.link.from);
          incoming.add(e.link.to);
        }
      }
      const topmost = (items: readonly (typeof list)[number][]) =>
        items.reduce((best, cur) => (cur.y < best.y || (cur.y === best.y && cur.x < best.x) ? cur : best));
      const roots = list.filter((c) => !incoming.has(c.id));
      const linkedRoots = roots.filter((c) => outgoing.has(c.id));
      if (linkedRoots.length) return topmost(linkedRoots);
      if (props.modelValue !== undefined) {
        const selected = list.find((c) => c.id === props.modelValue);
        if (selected) return selected;
      }
      return topmost(roots.length ? roots : list);
    }

    function fitPlane(initial = false): void {
      stopMotion();
      const el = viewport.value;
      if (!el || !coords.value.length) return;
      const { clientWidth: w, clientHeight: h } = el;
      if (w <= 44 || h <= 44) return;
      const boxes: { x: number; y: number; w: number; h: number }[] = [...coords.value, ...regions.value];
      for (const fleetEl of el.querySelectorAll<HTMLElement>(".j3-graph-plane > .j3-graph-fleet")) {
        const fw = fleetEl.offsetWidth;
        const fh = fleetEl.offsetHeight;
        if (fw > 0 && fh > 0) {
          boxes.push({ x: fleetEl.offsetLeft, y: fleetEl.offsetTop, w: fw, h: fh });
        }
      }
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
      fitZoom.value = z;
      if (initial && narrow.value && interactive.value && z < READABLE_ZOOM_THRESHOLD) {
        const focus = pickInitialFocus();
        if (focus && focus.w > 0 && focus.h > 0) {
          const pad = 16;
          const tz = Math.max(z, Math.min(READABLE_ZOOM_TARGET, (w - 2 * pad) / focus.w, (h - 2 * pad) / focus.h));
          if (tz > z * 1.001) {
            zoom.value = tz;
            const spanW = ww * tz;
            const spanH = hh * tz;
            dx.value =
              spanW <= w - 2 * pad
                ? (w - spanW) / 2 - x * tz
                : clampNumber(w / 2 - (focus.x + focus.w / 2) * tz, w - pad - (x + ww) * tz, pad - x * tz, 0);
            dy.value =
              spanH <= h - 2 * pad
                ? (h - spanH) / 2 - y * tz
                : clampNumber(h / 2 - (focus.y + focus.h / 2) * tz, h - pad - (y + hh) * tz, pad - y * tz, 0);
            return;
          }
        }
      }
      zoom.value = z;
      dx.value = (w - ww * z) / 2 - x * z;
      dy.value = (h - hh * z) / 2 - y * z;
    }

    function bringNodesIntoView(addedIds: readonly J3GraphNodeId[]): void {
      const el = viewport.value;
      if (!el || !addedIds.length) return;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      if (vw <= 44 || vh <= 44) return;
      const addedSet = new Set<J3GraphNodeId>(addedIds);
      const focusIds = new Set<J3GraphNodeId>(addedIds);
      const openedParents = new Set<J3GraphNodeId>();
      for (const link of safeLinks.value) {
        if (addedSet.has(link.to)) {
          focusIds.add(link.from);
          openedParents.add(link.from);
        }
      }
      for (const link of safeLinks.value) {
        if (openedParents.has(link.from)) focusIds.add(link.to);
      }
      const boxes = coords.value.filter((c) => focusIds.has(c.id));
      if (!boxes.length) return;
      const minX = Math.min(...boxes.map((b) => b.x));
      const minY = Math.min(...boxes.map((b) => b.y));
      const maxX = Math.max(...boxes.map((b) => b.x + b.w));
      const maxY = Math.max(...boxes.map((b) => b.y + b.h));
      const boxW = maxX - minX;
      const boxH = maxY - minY;
      if (![minX, minY, boxW, boxH].every(Number.isFinite) || boxW <= 0 || boxH <= 0) return;
      const curZ = zoom.value;
      const left = dx.value + minX * curZ;
      const right = dx.value + maxX * curZ;
      const top = dy.value + minY * curZ;
      const bottom = dy.value + maxY * curZ;
      if (left >= 0 && right <= vw && top >= 0 && bottom <= vh) return;

      const pad = 16;
      const availW = Math.max(1, vw - 2 * pad);
      const availH = Math.max(1, vh - 2 * pad);
      const nextZ = Math.min(curZ, availW / boxW, availH / boxH);
      if (!Number.isFinite(nextZ) || nextZ <= 0) return;

      let nextDx = dx.value;
      let nextDy = dy.value;
      if (nextZ < curZ || boxW * nextZ > availW) {
        nextDx = (vw - boxW * nextZ) / 2 - minX * nextZ;
      } else if (nextDx + minX * nextZ < pad) {
        nextDx = pad - minX * nextZ;
      } else if (nextDx + maxX * nextZ > vw - pad) {
        nextDx = vw - pad - maxX * nextZ;
      }
      if (nextZ < curZ || boxH * nextZ > availH) {
        nextDy = (vh - boxH * nextZ) / 2 - minY * nextZ;
      } else if (nextDy + minY * nextZ < pad) {
        nextDy = pad - minY * nextZ;
      } else if (nextDy + maxY * nextZ > vh - pad) {
        nextDy = vh - pad - maxY * nextZ;
      }
      zoom.value = nextZ;
      if (nextZ < fitZoom.value) fitZoom.value = nextZ;
      dx.value = nextDx;
      dy.value = nextDy;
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
      const mountedHost = viewport.value;
      const next: Record<string, ResolvedRegionColor> = {};
      for (const g of safeGroups.value) {
        if (!g.color) continue;
        const gidKey = typedIdKey(graphKey(g));
        const prior = inks.value[gidKey];
        if (prior && prior.source === g.color && (!mountedHost || prior.resolvedOnHost)) {
          next[gidKey] = prior;
          continue;
        }
        const resolved = resolveRegionColor(g.color, mountedHost);
        if (!resolved) continue;
        if (mountedHost && resolved.lightened && config.value.dev && !logged.has(g.color)) {
          logged.add(g.color);
          console.info(
            `J3Graph: region ${String(graphKey(g))} colour ${g.color} lightened to ${resolved.frame} (frame 3:1) and ${resolved.ink} (label 4.5:1) on black`,
          );
        }
        next[gidKey] = resolved;
      }
      if (JSON.stringify(next) !== JSON.stringify(inks.value)) inks.value = next;
    }

    regionInks();

    function revealTarget(target: Element | null, worldX: number, worldY: number): void {
      const vp = viewport.value;
      if (!vp || !target) return;
      const r = vp.getBoundingClientRect();
      const t = target.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && (t.width > 0 || t.height > 0)) {
        if (t.left < r.left || t.right > r.right || t.top < r.top || t.bottom > r.bottom) {
          dx.value = r.width / 2 - worldX * zoom.value;
          dy.value = r.height / 2 - worldY * zoom.value;
        }
        return;
      }
      const vw = vp.clientWidth;
      const vh = vp.clientHeight;
      if (vw > 0 && vh > 0) {
        const sx = dx.value + worldX * zoom.value;
        const sy = dy.value + worldY * zoom.value;
        if (sx < 0 || sx > vw || sy < 0 || sy > vh) {
          dx.value = vw / 2 - worldX * zoom.value;
          dy.value = vh / 2 - worldY * zoom.value;
        }
      }
    }

    function focusNode(i: number): void {
      const c = coords.value[i];
      if (!c || !viewport.value) return;
      cursor.value = i;
      const target = viewport.value.querySelectorAll<HTMLButtonElement>(".j3-graph-plane > .j3-node-chip")[i];
      if (!target) return;
      revealTarget(target, c.x + c.w / 2, c.y + c.h / 2);
      target.focus({ preventScroll: true });
    }

    function onNodeKeydown(e: KeyboardEvent, index: number): void {
      const count = safeNodes.value.length;
      if (!count) return;
      if (e.key === "Escape") {
        if (hoveredEdge.value !== null || focusedEdge.value !== null) {
          e.preventDefault();
          hoveredEdge.value = null;
          focusedEdge.value = null;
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
        const key = graphKey(v);
        return [typeof key, key, v.x, v.y, v.width, g.height, g.parent, n.group, g.nodes];
      });
    const customDataSig = (): string => {
      if (typeof props.layout !== "function") return "";
      const seen = new WeakSet<object>();
      try {
        return JSON.stringify([safeNodes.value, safeGroups.value], (_k, val) => {
          if (typeof val === "bigint") return String(val);
          if (typeof val === "object" && val !== null) {
            if (seen.has(val)) return "[Circular]";
            seen.add(val);
          }
          return val;
        });
      } catch {
        return String(++layoutEpoch);
      }
    };
    const structureSig = (): string =>
      JSON.stringify([props.density, geometrySig(safeNodes.value), geometrySig(safeGroups.value), customDataSig()]);

    function snapshot(): Map<Element, SnapshotEntry> {
      const el = viewport.value;
      const map = new Map<Element, SnapshotEntry>();
      if (!el || usePhoneList.value) return map;
      for (const n of el.querySelectorAll(".j3-graph-plane > .j3-node-chip, .j3-graph-region, .j3-graph-edge, svg text")) {
        const htmlEl = n as HTMLElement;
        const sizeEl = n.classList.contains("j3-node-chip")
          ? (n.querySelector<HTMLElement>(".j3-node-chip-body") ?? htmlEl)
          : htmlEl;
        map.set(n, {
          left: htmlEl.offsetLeft ?? 0,
          top: htmlEl.offsetTop ?? 0,
          w: sizeEl.offsetWidth ?? 0,
          h: sizeEl.offsetHeight ?? 0,
          d: n.getAttribute("d"),
          x: n.getAttribute("x"),
          y: n.getAttribute("y"),
        });
      }
      return map;
    }

    function flip(before: Map<Element, SnapshotEntry> | null, prevPlaneTransform: string): void {
      stopMotion();
      if (!before || isReduced() || usePhoneList.value || !viewport.value) return;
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
          const sizeEl = el.classList.contains("j3-node-chip")
            ? (el.querySelector<HTMLElement>(".j3-node-chip-body") ?? htmlEl)
            : htmlEl;
          const ox = old.left - htmlEl.offsetLeft;
          const oy = old.top - htmlEl.offsetTop;
          const w = sizeEl.offsetWidth;
          const h = sizeEl.offsetHeight;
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
      const currentLinks = safeLinks.value;
      for (let i = 0; i < currentLinks.length; i += 1) {
        const l = currentLinks[i];
        if (!drawn.has(l)) missing.push(l.id ?? i);
      }
      const sig = JSON.stringify(missing.map((id) => [typeof id, id]));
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
      const bodies = [...el.querySelectorAll<HTMLElement>(".j3-graph-plane > .j3-node-chip .j3-node-chip-body")];
      const sizes = bodies.map((n) => n.offsetHeight);
      const structure = structureSig();
      const sig = JSON.stringify([width, height, sizes, structure]);
      if (sig === previousSignature && lastLayout === props.layout) return;
      if (
        !ready ||
        width !== lastViewportWidth ||
        height !== lastViewportHeight ||
        props.density !== lastDensity ||
        lastLayout !== props.layout
      ) {
        forceFit = true;
      }
      previousSignature = sig;
      lastLayout = props.layout;
      lastDensity = props.density;
      lastViewportWidth = width;
      lastViewportHeight = height;
      if (!width || !height) {
        settled.value = false;
        return;
      }

      const first = priorSnapshot;
      const planeTransform = (el.firstElementChild as HTMLElement | null)?.style.transform ?? "";
      let nextPlacement = {
        nodes: new Map<J3GraphNodeId, J3GraphLayoutPlacement>(),
        groups: new Map<J3GraphNodeId, J3GraphLayoutPlacement>(),
      };

      if (typeof props.layout === "function") {
        const currentNodes = safeNodes.value;
        const currentGroups = safeGroups.value;
        const heights = new Map<J3GraphNodeId, number>(currentNodes.map((n, i) => [graphKey(n), sizes[i]]));
        try {
          const plan =
            props.layout({
              width,
              height,
              nodes: currentNodes,
              groups: currentGroups,
              measure: (id) => heights.get(id),
            }) ?? {};
          nextPlacement = {
            nodes: mapPlacements(plan.nodes, currentNodes),
            groups: mapPlacements(plan.groups, currentGroups),
          };
        } catch (error) {
          corrections = 0;
          emit("layout-error", error);
          if (serial > 0) return;
        }
      }

      const ticket = ++serial;
      settled.value = false;
      narrow.value = width < 490;
      dimensions.value = sizes;
      placement.value = nextPlacement;
      await nextTick();
      if (!viewport.value || ticket !== serial || unmounted) return;
      const nextBodies = [...viewport.value.querySelectorAll<HTMLElement>(".j3-graph-plane > .j3-node-chip .j3-node-chip-body")];
      if (
        !usePhoneList.value &&
        (nextBodies.length !== bodies.length || nextBodies.some((b, i) => b.offsetHeight !== sizes[i])) &&
        corrections++ < 3
      ) {
        previousSignature = "";
        scheduleMeasure();
        return;
      }
      corrections = 0;
      const fittedHeight = viewport.value.clientHeight;
      const currentIds = safeNodes.value.map(graphKey);
      const addedIds = ready ? currentIds.filter((id) => !previousNodeIds.has(id)) : [];
      if (forceFit) {
        fitPlane(true);
        forceFit = false;
      } else if (addedIds.length) {
        bringNodesIntoView(addedIds);
      }
      previousNodeIds = new Set(currentIds);
      await nextTick();
      if (!viewport.value || ticket !== serial || unmounted) return;
      if (!fixed.value && previousSignature === sig && fittedHeight !== height) {
        previousSignature = JSON.stringify([width, fittedHeight, sizes, structure]);
      }
      priorSnapshot = snapshot();
      if (ready) flip(first, planeTransform);
      ready = true;
      settled.value = true;
      reportRoutes();
      reconcileLiveComets();
    }

    function scheduleMeasure(): void {
      if (!scheduled && !unmounted) {
        scheduled = true;
        void nextTick(measure);
      }
    }

    function observe(): void {
      if (!viewport.value || !resizer || unmounted) return;
      resizer.disconnect();
      resizer.observe(viewport.value);
      viewport.value.querySelectorAll(".j3-graph-plane > .j3-node-chip .j3-node-chip-body").forEach((n) => resizer?.observe(n));
      scheduleMeasure();
    }

    const syncMotionState = (): void => {
      mediaReduced.value = Boolean(reducedMql?.matches);
      ancestorReduced.value = Boolean(viewport.value?.closest('[data-j3-motion="reduce"]'));
      if (isReduced()) {
        stopMotion();
        stopComets();
      } else {
        reconcileLiveComets();
      }
    };

    const onCoarseChange = (): void => {
      coarse.value = Boolean(coarseMql?.matches);
    };

    onMounted(() => {
      mounted.value = true;
      if (typeof matchMedia === "function") {
        reducedMql = matchMedia("(prefers-reduced-motion: reduce)");
        reducedMql.addEventListener?.("change", syncMotionState);
        coarseMql = matchMedia("(pointer: coarse)");
        coarse.value = coarseMql.matches;
        coarseMql.addEventListener?.("change", onCoarseChange);
      }
      if (typeof MutationObserver === "function" && viewport.value) {
        ancestorMotionObserver = new MutationObserver(syncMotionState);
        for (let node: Element | null = viewport.value; node; node = node.parentElement) {
          ancestorMotionObserver.observe(node, { attributes: true, attributeFilter: ["data-j3-motion"] });
        }
      }
      syncMotionState();
      if (typeof ResizeObserver === "function") {
        resizer = new ResizeObserver(scheduleMeasure);
        labelResizer = new ResizeObserver(measureLabels);
        observe();
      } else {
        scheduleMeasure();
      }
      observeLabels();
      regionInks();
      if (typeof document !== "undefined" && document.fonts?.ready) {
        void document.fonts.ready.then(() => {
          if (unmounted) return;
          measureLabels();
          forceFit = true;
          previousSignature = "";
          scheduleMeasure();
        });
      }
      void nextTick(() => {
        if (unmounted) return;
        reportRoutes();
        reconcileLiveComets();
      });
    });

    onBeforeUnmount(() => {
      unmounted = true;
      resizer?.disconnect();
      resizer = null;
      labelResizer?.disconnect();
      observedLabels.clear();
      ancestorMotionObserver?.disconnect();
      ancestorMotionObserver = null;
      reducedMql?.removeEventListener?.("change", syncMotionState);
      coarseMql?.removeEventListener?.("change", onCoarseChange);
      stopMotion();
      stopComets();
    });

    watch(
      [structureSig, () => props.layout, usePhoneList],
      () => {
        if (cursor.value >= safeNodes.value.length) cursor.value = 0;
        observe();
        if (!resizer) scheduleMeasure();
      },
      { flush: "post" },
    );

    watch(
      () => JSON.stringify(safeGroups.value.map((g) => {
        const k = graphKey(g);
        return [typeof k, k, g.color];
      })),
      regionInks,
      { flush: "post" },
    );

    watch(
      () => JSON.stringify(safeLinks.value.map((l) => [typeof l.id, l.id, typeof l.from, l.from, typeof l.to, l.to, l.pulse, l.color, l.signalColor])),
      () => {
        if (ready && !scheduled) reportRoutes();
        if (isReduced()) stopComets();
        else reconcileLiveComets();
      },
      { flush: "post" },
    );

    watch(
      () => config.value.motion,
      syncMotionState,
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
        if (hoveredEdge.value !== null || focusedEdge.value !== null) {
          hoveredEdge.value = null;
          focusedEdge.value = null;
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
      get zoom() {
        return zoom.value;
      },
      zoomIn,
      zoomOut,
    } satisfies J3GraphMethods);

    function forwardNodeSlots(node: J3GraphNode): Record<string, () => VNodeChild> {
      const forwardedSlots: Record<string, () => VNodeChild> = {};
      for (const slotName of NODE_SLOT_NAMES) {
        const slotFn = slots[slotName];
        if (slotFn) forwardedSlots[slotName] = () => slotFn({ node } satisfies J3GraphSlotProps) as VNodeChild;
      }
      return forwardedSlots;
    }

    function renderFleetList(parentNode: J3GraphNode, nid: J3GraphNodeId, style?: Record<string, string>): VNodeChild {
      const allChildren = compactArray(parentNode.children);
      if (!allChildren.length) return null;
      const nidKey = typedIdKey(nid);
      const expanded = Boolean(expandedFleets.value[nidKey]);
      const limit = safeFleetLimit.value;
      const visibleChildren = expanded ? allChildren : allChildren.slice(0, limit);
      const hiddenCount = allChildren.length - visibleChildren.length;
      const parentDim = isDim(nid);

      return h(
        "div",
        {
          key: `fleet-${nidKey}`,
          class: "j3-graph-fleet",
          "data-fleet-parent": String(nid),
          role: "list",
          "aria-label": `${parentNode.title || graphLabel(parentNode)} workers`,
          style,
        },
        [
          ...visibleChildren.map((child, ci) => {
            const cid = graphKey(child);
            const cidKey = typedIdKey(cid);
            const childDim = parentDim && isDim(cid);
            return h(
              "div",
              { key: `fleet-item-${nidKey}-${cidKey}-${ci}`, class: "j3-graph-fleet-row", role: "listitem" },
              h(
                J3NodeChip,
                {
                  density: "compact",
                  label: child.title || graphLabel(child),
                  title: child.title,
                  role: child.role,
                  state: child.state,
                  time: child.time,
                  model: child.model,
                  meta: child.meta,
                  counts: child.counts,
                  context: child.context,
                  tokens: child.tokens,
                  color: child.color,
                  selected: cid === props.modelValue,
                  selectable: props.selectable,
                  class: [child.class, "j3-graph-fleet-chip", { "j3-node-chip--dim": childDim }],
                  onMouseenter: () => emit("hover", cid),
                  onMouseleave: () => emit("hover", null),
                  onFocus: () => emit("hover", cid),
                  onBlur: () => emit("hover", null),
                  onSelect: () => {
                    emit("update:modelValue", cid);
                    emit("select", child);
                  },
                },
                forwardNodeSlots(child),
              ),
            );
          }),
          allChildren.length > limit
            ? h(
                "div",
                { class: "j3-graph-fleet-row j3-graph-fleet-row--more", role: "listitem" },
                h(
                  "button",
                  {
                    type: "button",
                    class: "j3-graph-fleet-more",
                    "aria-expanded": String(expanded),
                    onClick: () => toggleFleet(nidKey),
                  },
                  expanded ? "Show fewer" : `+${hiddenCount} more`,
                ),
              )
            : null,
        ],
      );
    }

    function renderPhoneList(): VNode {
      const nodesById = new Map<J3GraphNodeId, J3GraphNode>(safeNodes.value.map((n) => [graphKey(n), n]));
      const childrenByParent = new Map<J3GraphNodeId, J3GraphNodeId[]>();
      const hasIncoming = new Set<J3GraphNodeId>();
      for (const link of safeLinks.value) {
        if (!nodesById.has(link.from) || !nodesById.has(link.to) || link.from === link.to) continue;
        hasIncoming.add(link.to);
        const arr = childrenByParent.get(link.from);
        if (arr) {
          if (!arr.includes(link.to)) arr.push(link.to);
        } else {
          childrenByParent.set(link.from, [link.to]);
        }
      }
      const roots = safeNodes.value.filter((n) => !hasIncoming.has(graphKey(n)));
      const visited = new Set<J3GraphNodeId>();

      const onPhoneKeydown = (e: KeyboardEvent): void => {
        const listEl = viewport.value?.querySelector(".j3-graph-phone-list");
        if (!listEl) return;
        const activeBtn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>("button.j3-node-chip, button.j3-graph-fleet-more");
        if (!activeBtn) return;
        const buttons = [...listEl.querySelectorAll<HTMLButtonElement>("button.j3-node-chip, button.j3-graph-fleet-more")];
        const idx = buttons.indexOf(activeBtn);
        if (idx < 0 || !buttons.length) return;
        let next = -1;
        if (e.key === "ArrowDown") next = (idx + 1) % buttons.length;
        else if (e.key === "ArrowUp") next = (idx - 1 + buttons.length) % buttons.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = buttons.length - 1;
        if (next < 0) return;
        e.preventDefault();
        buttons[next]?.focus();
      };

      const renderBranch = (node: J3GraphNode, depth: number): VNodeChild => {
        const nid = graphKey(node);
        if (visited.has(nid)) return null;
        visited.add(nid);
        const nidKey = typedIdKey(nid);
        const linkedChildIds = (childrenByParent.get(nid) ?? []).filter((cid) => !visited.has(cid));
        const hasFleetChildren = Array.isArray(node.children) && node.children.length > 0;
        return h(
          "div",
          {
            key: `phone-node-${nidKey}`,
            class: ["j3-graph-phone-branch", { "j3-graph-phone-branch--nested": depth > 0 }],
            role: "listitem",
            "data-depth": String(depth),
          },
          [
            h(
              J3NodeChip,
              {
                density: "compact",
                label: node.title || graphLabel(node),
                title: node.title,
                role: node.role,
                state: node.state,
                time: node.time,
                model: node.model,
                meta: node.meta,
                counts: node.counts,
                context: node.context,
                tokens: node.tokens,
                color: node.color,
                selected: nid === props.modelValue,
                selectable: props.selectable,
                class: [node.class, "j3-graph-phone-chip", { "j3-node-chip--dim": isDim(nid) }],
                onMouseenter: () => emit("hover", nid),
                onMouseleave: () => emit("hover", null),
                onFocus: () => emit("hover", nid),
                onBlur: () => emit("hover", null),
                onSelect: () => {
                  emit("update:modelValue", nid);
                  emit("select", node);
                },
              },
              forwardNodeSlots(node),
            ),
            hasFleetChildren ? renderFleetList(node, nid) : null,
            linkedChildIds.length
              ? h(
                  "div",
                  { class: "j3-graph-phone-children", role: "list" },
                  linkedChildIds.map((cid) => {
                    const childNode = nodesById.get(cid);
                    return childNode ? renderBranch(childNode, depth + 1) : null;
                  }),
                )
              : null,
          ],
        );
      };

      const treeBranches: VNodeChild[] = [];
      for (const root of roots) treeBranches.push(renderBranch(root, 0));
      for (const node of safeNodes.value) {
        if (!visited.has(graphKey(node))) treeBranches.push(renderBranch(node, 0));
      }

      return h(
        "div",
        {
          class: "j3-graph-phone-list",
          role: "list",
          "aria-label": props.label || "Graph",
          onKeydown: onPhoneKeydown,
        },
        treeBranches,
      );
    }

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
      const nodeCount = safeNodes.value.length;
      const viewportHeight =
        !fixed.value && narrow.value && nodeCount <= 4
          ? Math.max(safeHeight.value, nodeCount * 184 + 76)
          : safeHeight.value;
      const activeEdges =
        hoveredEdge.value !== null || focusedEdge.value !== null
          ? edges.value.filter((e) => {
              const k = typedIdKey(e.id);
              return k === hoveredEdge.value || k === focusedEdge.value;
            })
          : [];
      const reducedNow = isReduced();
      const palette = markerColours.value;
      const isHot = (k: string): boolean => hoveredEdge.value === k || focusedEdge.value === k;
      const portMap = new Map<string, { pk: string; from: J3GraphNodeId; x: number; y: number; rank: number; stroke: string }>();

      const touchListeners = interactive.value
        ? {
            onTouchstart: touchStart,
            onTouchmove: touchMove,
            onTouchend: touchEnd,
            onTouchcancel: touchEnd,
          }
        : {};

      const phoneMode = usePhoneList.value;

      return h(
        "div",
        {
          class: "j3-stack j3-graph-root",
          "data-j3-cmp": "J3Graph",
          "data-j3-selectable": String(selectable.value),
          onKeydown: onShortcut,
        },
        [
          interactive.value && props.controls !== "external" && !phoneMode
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
                  "j3-graph--static": !interactive.value || phoneMode,
                  "j3-graph--zoomed": !phoneMode && zoomed.value,
                  "j3-graph--phone-list": phoneMode,
                },
              ],
              role: "group",
              "aria-label": props.label || "Graph",
              "data-j3-ready": settled.value ? "true" : undefined,
              "data-j3-phone-list": phoneMode ? "true" : undefined,
              style: phoneMode ? undefined : { height: `${viewportHeight}px` },
              onPointerdown: phoneMode ? undefined : startPan,
              onWheel: phoneMode
                ? undefined
                : (e: WheelEvent) => {
                    if (e.ctrlKey && interactive.value) {
                      e.preventDefault();
                      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      scale(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - r.left, e.clientY - r.top);
                    }
                  },
              ...(phoneMode ? {} : touchListeners),
            },
            phoneMode
              ? renderPhoneList()
              : h(
              "div",
              {
                class: "j3-graph-plane",
                style: { transform: `translate(${dx.value}px,${dy.value}px) scale(${zoom.value})` },
              },
              [
                ...regions.value.map(({ group, id: gid, x, y, w, h: rh }) => {
                  const gidKey = typedIdKey(gid);
                  const ink = inks.value[gidKey];
                  return h(
                    "div",
                    {
                      key: `region-${gidKey}`,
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
                            id: `${uid}-m${j}`,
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
                      const eidKey = typedIdKey(e.id);
                      const hot = isHot(eidKey);
                      const isLive = Boolean(e.link.pulse);
                      const dimEdge = isDim(e.link.from) || isDim(e.link.to);
                      const selectedEdge = selectedEdgeKeys.value.has(eidKey) && !dimEdge;
                      const resolvedInk = edgeInk(e.link);
                      const baseStroke = hot
                        ? "var(--color-v5-heading)"
                        : selectedEdge
                          ? "var(--color-v5-bright)"
                          : isLive && reducedNow
                            ? "var(--color-v5-bright)"
                            : resolvedInk || "var(--color-v5-edge)";
                      const headColor = hot
                        ? "var(--color-v5-heading)"
                        : selectedEdge
                          ? "var(--color-v5-bright)"
                          : resolvedInk || "var(--color-v5-bright)";
                      const markerIndex = Math.max(0, palette.indexOf(headColor));
                      if (e.pts.length >= 2) {
                        const [px, py] = e.pts[0];
                        const rank = hot ? 3 : selectedEdge ? 2 : dimEdge ? 0 : 1;
                        const pk = `${typedIdKey(e.link.from)}|${px}|${py}`;
                        const cur = portMap.get(pk);
                        if (!cur || rank > cur.rank) portMap.set(pk, { pk, from: e.link.from, x: px, y: py, rank, stroke: baseStroke });
                      }

                      return h(
                        "g",
                        {
                          key: eidKey,
                          class: [
                            "j3-graph-edge-group",
                            {
                              "j3-graph-edge-group--hot": hot,
                              "j3-graph-edge-group--selected": selectedEdge,
                              "j3-graph-edge-group--trunk": Boolean(e.trunk),
                              "j3-graph-edge-group--live": isLive,
                            },
                          ],
                          tabindex: 0,
                          role: "img",
                          "aria-label": `${String(e.link.from)} to ${String(e.link.to)}${e.link.label ? ` · ${e.link.label}` : ""}`,
                          onMouseenter: () => {
                            hoveredEdge.value = eidKey;
                          },
                          onMouseleave: () => {
                            if (hoveredEdge.value === eidKey) hoveredEdge.value = null;
                          },
                          onFocus: (event: FocusEvent) => {
                            focusedEdge.value = eidKey;
                            revealTarget(event.currentTarget as Element | null, e.x, e.y);
                          },
                          onBlur: () => {
                            if (focusedEdge.value === eidKey) focusedEdge.value = null;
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
                            "data-link-key": eidKey,
                            "data-trunk": e.trunk ? "true" : undefined,
                            "data-pts": JSON.stringify(e.pts),
                            fill: "none",
                            stroke: baseStroke,
                            "stroke-width": hot || selectedEdge ? 1.5 : 1,
                            "stroke-linecap": "round",
                            "stroke-linejoin": "round",
                            "marker-end": `url(#${uid}-m${markerIndex})`,
                          }),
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
                                  stroke: focusedEdge.value === eidKey
                                    ? "var(--color-v5-focus)"
                                    : hot
                                      ? "var(--color-v5-accent)"
                                      : "var(--color-v5-data-rule)",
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
                    ...edges.value
                      .filter((e) => {
                        if (!e.trunk) return false;
                        const k = typedIdKey(e.id);
                        return isHot(k) || (selectedEdgeKeys.value.has(k) && !isDim(e.link.from) && !isDim(e.link.to));
                      })
                      .sort((a, b) => Number(isHot(typedIdKey(a.id))) - Number(isHot(typedIdKey(b.id))))
                      .map((e) => {
                        const eidKey = typedIdKey(e.id);
                        const hot = isHot(eidKey);
                        const markerIndex = hot ? 1 : 0;
                        const stroke = palette[markerIndex];
                        return h("g", { key: `active-${eidKey}`, class: "j3-graph-edge-active", "aria-hidden": "true" }, [
                          h("path", {
                            d: e.path,
                            class: "j3-graph-edge-active-path",
                            fill: "none",
                            stroke,
                            "stroke-width": 1.5,
                            "stroke-linecap": "round",
                            "stroke-linejoin": "round",
                            "marker-end": `url(#${uid}-m${markerIndex})`,
                          }),
                          e.link.label
                            ? h("g", { class: "j3-graph-edge-active-label" }, [
                                h("rect", {
                                  x: e.x - e.lw / 2,
                                  y: e.y - e.lh / 2,
                                  width: e.lw,
                                  height: e.lh,
                                  rx: 3,
                                  fill: hot ? "var(--color-v5-hover)" : "var(--color-v5-canvas)",
                                  stroke: focusedEdge.value === eidKey
                                    ? "var(--color-v5-focus)"
                                    : hot
                                      ? "var(--color-v5-accent)"
                                      : "var(--color-v5-data-rule)",
                                  "stroke-width": 1,
                                }),
                                h("text", { x: e.x, y: e.y + 4, "text-anchor": "middle", fill: stroke }, e.link.label),
                              ])
                            : null,
                        ]);
                      }),
                    ...Array.from(portMap.values(), (p) =>
                      h("circle", {
                        key: `port-${p.pk}`,
                        class: ["j3-graph-port", { "j3-graph-port--active": p.rank >= 2 }],
                        "data-node": String(p.from),
                        cx: p.x,
                        cy: p.y,
                        r: 3,
                        fill: "var(--color-v5-canvas)",
                        stroke: p.stroke,
                        "stroke-width": p.rank >= 2 ? 1.5 : 1,
                        "aria-hidden": "true",
                      }),
                    ),
                    ...edges.value.map((e) => {
                      const eidKey = typedIdKey(e.id);
                      const comet = reducedNow ? undefined : comets.value[eidKey];
                      if (!comet) return null;
                      return h("g", { key: `comet-${eidKey}`, class: "j3-graph-comet", "data-link": String(e.id), "data-link-key": eidKey, "aria-hidden": "true" }, [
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
                      ]);
                    }),
                  ],
                ),
                ...coords.value.map(({ node, id: nid, x, y, w, h: nh }, i) => {
                  const nidKey = typedIdKey(nid);
                  const edgeHot = activeEdges.some((ae) => ae.link.from === nid || ae.link.to === nid);
                  return h(
                    J3NodeChip,
                    {
                      key: nidKey,
                      density: props.density,
                      label: node.title || graphLabel(node),
                      title: node.title,
                      role: node.role,
                      state: node.state,
                      time: node.time,
                      model: node.model,
                      meta: node.meta,
                      counts: node.counts,
                      context: node.context,
                      tokens: node.tokens,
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
                      onFocus: (event: FocusEvent) => {
                        revealTarget(event.currentTarget as Element | null, x + w / 2, y + nh / 2);
                        emit("hover", nid);
                      },
                      onBlur: () => emit("hover", null),
                      onKeydown: (e: KeyboardEvent) => onNodeKeydown(e, i),
                      onSelect: () => {
                        cursor.value = i;
                        emit("update:modelValue", nid);
                        emit("select", node);
                      },
                    },
                    forwardNodeSlots(node),
                  );
                }),
                ...coords.value.map(({ node, id: nid, x, y, w, h: nh }) =>
                  Array.isArray(node.children) && node.children.length
                    ? renderFleetList(node, nid, {
                        left: `${x + 14}px`,
                        top: `${y + nh}px`,
                        width: `${Math.max(120, w - 14)}px`,
                      })
                    : null,
                ),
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
