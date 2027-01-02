import type { J3StatusState } from "../metadata/display";
import type { J3FlameGraphItem, J3FlameGraphUnit } from "../metadata/operations-charts";
import { finiteNumber } from "./charts";
import { numberText } from "./money";

export interface NormalizedFlameSpan {
  readonly item: J3FlameGraphItem;
  readonly originalIndex: number;
  readonly id: string;
  readonly parentId: string | null;
  readonly depth: number;
  readonly label: string;
  readonly worker: string | null;
  readonly state: J3StatusState | null;
  readonly detail: string | null;
  readonly start: number | null;
  readonly end: number | null;
  readonly duration: number | null;
  readonly selfDuration: number | null;
  readonly timingRecorded: boolean;
}

export interface NormalizedFlameLane {
  readonly depth: number;
  readonly laneIndex: number;
  readonly spans: readonly NormalizedFlameSpan[];
}

export interface NormalizedFlameGraph {
  readonly entries: readonly NormalizedFlameSpan[];
  readonly byId: ReadonlyMap<string, NormalizedFlameSpan>;
  readonly timedRows: readonly NormalizedFlameLane[];
  readonly unrecorded: readonly NormalizedFlameSpan[];
  readonly runStart: number | null;
  readonly runEnd: number | null;
  readonly runDuration: number | null;
}

export interface FlameZoomWindow {
  readonly zoomed: NormalizedFlameSpan | null;
  readonly ancestors: readonly NormalizedFlameSpan[];
  readonly ancestorIds: ReadonlySet<string>;
  readonly windowStart: number;
  readonly windowEnd: number;
  readonly windowDuration: number;
}

export interface FlameAxisTick {
  readonly percent: number;
  readonly value: number;
  readonly text: string;
}

export const NOT_RECORDED = "Not recorded";

/** Formats a finite duration or timestamp in ms/s into compact tabular text. */
export function formatFlameTime(value: number | null, unit: J3FlameGraphUnit = "ms"): string {
  if (value === null || !Number.isFinite(value)) return NOT_RECORDED;
  const ms = unit === "s" ? value * 1000 : value;
  if (!Number.isFinite(ms)) return NOT_RECORDED;
  const abs = Math.abs(ms);
  const sign = ms < 0 ? "-" : "";
  if (abs === 0) return unit === "s" ? "0 s" : "0 ms";
  const roundedMs = Math.round(abs * 10) / 10;
  if (roundedMs < 1000) {
    return `${sign}${numberText(roundedMs)} ms`;
  }
  const rawSec = abs / 1000;
  const displaySec = rawSec < 10 ? Math.round(rawSec * 100) / 100 : Math.round(rawSec * 10) / 10;
  if (displaySec < 60) {
    const text = Number.isInteger(displaySec)
      ? String(displaySec)
      : displaySec.toFixed(displaySec < 10 ? 2 : 1).replace(/\.?0+$/, "");
    return `${sign}${text} s`;
  }
  const totalSec = Math.round(abs / 1000);
  const mins = Math.floor(totalSec / 60);
  const remSec = totalSec % 60;
  return remSec > 0 ? `${sign}${mins}m ${remSec}s` : `${sign}${mins}m`;
}

/** Formats a percentage share of total/zoomed time; returns "Not recorded" when either side is unavailable. */
export function formatFlameShare(duration: number | null, total: number | null): string {
  if (duration === null || total === null || !Number.isFinite(duration) || !Number.isFinite(total) || total <= 0) {
    return NOT_RECORDED;
  }
  const pct = (duration / total) * 100;
  if (pct > 0 && pct < 0.1) return "<0.1%";
  const rounded = Math.round(pct * 10) / 10;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)}%`;
}

/** Maps a J3StatusState to a canonical flame tone key aligned with D-109 status colours. */
export function flameToneForState(state: J3StatusState | null): string {
  if (!state) return "default";
  switch (state) {
    case "working":
      return "working";
    case "needs-you":
    case "waiting":
      return "attention";
    case "merged":
      return "merged";
    case "review":
      return "review";
    case "queued":
      return "queued";
    case "ok":
    case "success":
    case "online":
      return "ok";
    case "warn":
    case "warning":
    case "away":
      return "warn";
    case "fail":
    case "failed":
    case "error":
    case "blocked":
    case "down":
    case "busy":
      return "danger";
    case "info":
      return "info";
    case "idle":
    case "unknown":
    case "absent":
    case "offline":
      return "quiet";
    default:
      return "default";
  }
}

/** Normalizes raw flame-graph items without ever inventing missing timing values. */
export function normalizeFlameGraph(
  items: readonly J3FlameGraphItem[] | undefined,
): NormalizedFlameGraph {
  const raw = Array.isArray(items) ? items : [];

  interface Draft {
    item: J3FlameGraphItem;
    originalIndex: number;
    id: string;
    parentId: string | null;
    explicitDepth: number | null;
    label: string;
    worker: string | null;
    state: J3StatusState | null;
    detail: string | null;
    start: number | null;
    end: number | null;
    duration: number | null;
    timingRecorded: boolean;
  }

  const drafts: Draft[] = [];
  const usedIds = new Set<string>();
  const draftById = new Map<string, Draft>();

  for (let i = 0; i < raw.length; i++) {
    if (!(i in raw) || raw[i] == null || typeof raw[i] !== "object") continue;
    const item = raw[i]!;
    let id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : `span-${i}`;
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix++;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    const parentId = typeof item.parentId === "string" && item.parentId.trim() ? item.parentId.trim() : null;
    const rawDepth = finiteNumber(item.depth);
    const explicitDepth = rawDepth !== null && rawDepth >= 0 ? Math.floor(rawDepth) : null;
    const label = typeof item.label === "string" && item.label.trim() ? item.label.trim() : `Step ${i + 1}`;
    const worker = typeof item.worker === "string" && item.worker.trim() ? item.worker.trim() : null;
    const state = typeof item.state === "string" && item.state.trim() ? (item.state.trim() as J3StatusState) : null;
    const detail = typeof item.detail === "string" && item.detail.trim() ? item.detail.trim() : null;

    const rawStart = finiteNumber(item.start);
    const rawEnd = finiteNumber(item.end);
    const rawDuration = finiteNumber(item.duration);

    let start: number | null = rawStart;
    let end: number | null = rawEnd;
    let duration: number | null = null;
    let timingRecorded = false;

    if (rawStart !== null && rawEnd !== null) {
      start = Math.min(rawStart, rawEnd);
      end = Math.max(rawStart, rawEnd);
      duration = end - start;
      timingRecorded = true;
    } else if (rawStart !== null && rawDuration !== null && rawDuration >= 0) {
      start = rawStart;
      duration = rawDuration;
      end = rawStart + rawDuration;
      timingRecorded = true;
    } else {
      // Partial or missing timing: keep whatever was recorded, never invent missing start/end/duration.
      start = rawStart;
      end = rawEnd;
      duration = rawDuration !== null && rawDuration >= 0 ? rawDuration : null;
      timingRecorded = false;
    }

    const draft: Draft = {
      item,
      originalIndex: i,
      id,
      parentId,
      explicitDepth,
      label,
      worker,
      state,
      detail,
      start,
      end,
      duration,
      timingRecorded,
    };
    drafts.push(draft);
    draftById.set(id, draft);
  }

  // Compute cycle-safe depth from parentId chain, falling back to explicitDepth or 0.
  const depthMemo = new Map<string, number>();
  function resolveDepth(draft: Draft): number {
    const cached = depthMemo.get(draft.id);
    if (cached !== undefined) return cached;
    const visited = new Set<string>([draft.id]);
    let depth = 0;
    let cur = draft;
    while (cur.parentId && draftById.has(cur.parentId)) {
      if (visited.has(cur.parentId)) {
        depth = cur.explicitDepth ?? 0;
        break;
      }
      visited.add(cur.parentId);
      cur = draftById.get(cur.parentId)!;
      const parentCached = depthMemo.get(cur.id);
      if (parentCached !== undefined) {
        depth += parentCached + 1;
        break;
      }
      depth++;
    }
    if (depth === 0 && draft.explicitDepth !== null && (!draft.parentId || !draftById.has(draft.parentId))) {
      depth = draft.explicitDepth;
    }
    depthMemo.set(draft.id, depth);
    return depth;
  }

  // Direct children map for self-time calculation (only when all direct children have recorded timing).
  const childrenByParent = new Map<string, Draft[]>();
  for (const draft of drafts) {
    if (draft.parentId && draft.parentId !== draft.id && draftById.has(draft.parentId)) {
      const list = childrenByParent.get(draft.parentId);
      if (list) list.push(draft);
      else childrenByParent.set(draft.parentId, [draft]);
    }
  }

  const entries: NormalizedFlameSpan[] = [];
  const byId = new Map<string, NormalizedFlameSpan>();
  const rowMap = new Map<number, NormalizedFlameSpan[]>();
  const unrecorded: NormalizedFlameSpan[] = [];

  let minStart = Infinity;
  let maxEnd = -Infinity;

  for (const draft of drafts) {
    const depth = resolveDepth(draft);
    let selfDuration: number | null = null;
    if (draft.timingRecorded && draft.duration !== null) {
      const children = childrenByParent.get(draft.id);
      if (!children || children.length === 0) {
        selfDuration = draft.duration;
      } else if (children.every((c) => c.timingRecorded && c.start !== null && c.end !== null)) {
        // Compute merged child intervals clamped to parent [start, end] so overlapping sibling workers never double-subtract.
        const intervals = children
          .map((c) => [Math.max(draft.start!, c.start!), Math.min(draft.end!, c.end!)] as const)
          .filter(([s, e]) => e > s)
          .sort((a, b) => a[0] - b[0]);
        let covered = 0;
        let curS = -Infinity;
        let curE = -Infinity;
        for (const [s, e] of intervals) {
          if (s > curE) {
            if (curE > curS) covered += curE - curS;
            curS = s;
            curE = e;
          } else if (e > curE) {
            curE = e;
          }
        }
        if (curE > curS) covered += curE - curS;
        selfDuration = Math.max(0, draft.duration - covered);
      } else {
        // A child has unrecorded timing; do not invent self duration.
        selfDuration = null;
      }
    }

    const resolvedParent =
      draft.parentId && draft.parentId !== draft.id && draftById.has(draft.parentId) ? draft.parentId : null;

    const span: NormalizedFlameSpan = {
      item: draft.item,
      originalIndex: draft.originalIndex,
      id: draft.id,
      parentId: resolvedParent,
      depth,
      label: draft.label,
      worker: draft.worker,
      state: draft.state,
      detail: draft.detail,
      start: draft.start,
      end: draft.end,
      duration: draft.duration,
      selfDuration,
      timingRecorded: draft.timingRecorded,
    };

    entries.push(span);
    byId.set(span.id, span);

    if (span.timingRecorded && span.start !== null && span.end !== null) {
      if (span.start < minStart) minStart = span.start;
      if (span.end > maxEnd) maxEnd = span.end;
      const row = rowMap.get(depth);
      if (row) row.push(span);
      else rowMap.set(depth, [span]);
    } else {
      unrecorded.push(span);
    }
  }

  const depths = [...rowMap.keys()].sort((a, b) => a - b);
  const timedRows: NormalizedFlameLane[] = [];
  for (const depth of depths) {
    const row = rowMap.get(depth)!;
    row.sort((a, b) => (a.start! - b.start!) || (a.end! - b.end!) || (a.originalIndex - b.originalIndex));
    // Pack overlapping sibling spans at the same depth into separate sub-lanes so none occlude each other.
    const subLanes: NormalizedFlameSpan[][] = [];
    for (const span of row) {
      let placed = false;
      for (const lane of subLanes) {
        const last = lane[lane.length - 1]!;
        const nonOverlapping =
          last.end! < span.start! || (last.end! === span.start! && last.duration! > 0);
        if (nonOverlapping) {
          lane.push(span);
          placed = true;
          break;
        }
      }
      if (!placed) subLanes.push([span]);
    }
    for (let laneIndex = 0; laneIndex < subLanes.length; laneIndex++) {
      timedRows.push({ depth, laneIndex, spans: subLanes[laneIndex]! });
    }
  }

  const hasTiming = Number.isFinite(minStart) && Number.isFinite(maxEnd);
  const runStart = hasTiming ? minStart : null;
  const runEnd = hasTiming ? maxEnd : null;
  const runDuration = hasTiming ? Math.max(0, maxEnd - minStart) : null;

  return {
    entries,
    byId,
    timedRows,
    unrecorded,
    runStart,
    runEnd,
    runDuration,
  };
}

/** Resolves the active horizontal zoom window and ancestor breadcrumb chain. */
export function computeZoomWindow(
  graph: NormalizedFlameGraph,
  zoomId: string | null,
): FlameZoomWindow {
  const baseStart = graph.runStart ?? 0;
  const baseEnd = graph.runEnd ?? 0;
  const baseDuration = Math.max(0, baseEnd - baseStart);

  if (!zoomId) {
    return {
      zoomed: null,
      ancestors: [],
      ancestorIds: new Set(),
      windowStart: baseStart,
      windowEnd: baseEnd,
      windowDuration: baseDuration,
    };
  }

  const target = graph.byId.get(zoomId);
  if (!target || !target.timingRecorded || target.start === null || target.end === null) {
    return {
      zoomed: null,
      ancestors: [],
      ancestorIds: new Set(),
      windowStart: baseStart,
      windowEnd: baseEnd,
      windowDuration: baseDuration,
    };
  }

  const ancestors: NormalizedFlameSpan[] = [];
  const visited = new Set<string>([target.id]);
  let cur = target;
  while (cur.parentId && !visited.has(cur.parentId)) {
    const parent = graph.byId.get(cur.parentId);
    if (!parent) break;
    visited.add(parent.id);
    ancestors.unshift(parent);
    cur = parent;
  }

  return {
    zoomed: target,
    ancestors,
    ancestorIds: new Set(ancestors.map((a) => a.id)),
    windowStart: target.start,
    windowEnd: target.end,
    windowDuration: Math.max(0, target.end - target.start),
  };
}

/** Computes 5 evenly spaced time-axis ruler ticks for the current zoom window. */
export function flameAxisTicks(
  windowStart: number,
  windowEnd: number,
  unit: J3FlameGraphUnit = "ms",
): readonly FlameAxisTick[] {
  const span = Math.max(0, windowEnd - windowStart);
  const stops = [0, 25, 50, 75, 100];
  return stops.map((percent) => {
    const value = windowStart + (span * percent) / 100;
    return {
      percent,
      value,
      text: formatFlameTime(value, unit),
    };
  });
}
