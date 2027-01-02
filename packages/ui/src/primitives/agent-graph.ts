import type {
  J3AgentGraphAgent,
  J3AgentGraphCall,
  J3AgentGraphCallDirection,
  J3AgentGraphCallState,
  J3AgentGraphDensity,
  J3AgentGraphFilter,
  J3AgentGraphGroup,
  J3AgentGraphState,
  J3AgentGraphTool,
} from "../metadata/agent-graph";
import type {
  J3GraphColorRole,
  J3GraphDensity,
  J3GraphGroup,
  J3GraphLegendItem,
  J3GraphLink,
  J3GraphNode,
  J3GraphNodeId,
  J3GraphPulseOptions,
} from "../metadata/graph";

export const NOT_RECORDED_LABEL = "Not recorded";
export const TOOLS_GROUP_ID = "__j3_agent_graph_tools__";
export const AUTO_COMPACT_AGENT_THRESHOLD = 12;

const isFailed = (s?: string) => s === "failed" || s === "error" || s === "blocked";
export const isAttentionAgentState = (s?: string) => s === "needs-you" || isFailed(s);
export const isActiveCallState = (s?: J3AgentGraphCallState) => s === "calling" || s === "answering";
const clean = (v?: string | null) => (typeof v === "string" ? v.trim() : "");

export const formatRecordedValue = (v: string | null | undefined, fb = NOT_RECORDED_LABEL) => clean(v) || fb;
export const formatRecordedDuration = (ms: number | null | undefined, fb = NOT_RECORDED_LABEL) =>
  typeof ms === "number" && Number.isFinite(ms) && ms >= 0 ? `${Math.round(ms)} ms` : fb;

export const callLinkId = (c: J3AgentGraphCall, i: number) => clean(c.id) || `call:${c.agentId}->${c.toolId}:${i}`;

/** Non-redirected J3Graph pulse options (avoids banned 5–50° / 190–250° identity hues). */
export function callPulseOptions(
  s?: J3AgentGraphCallState,
  d?: J3AgentGraphCallDirection,
  loop = false,
): J3GraphPulseOptions {
  if (s === "failed") return { kind: "failed", loop };
  if (s === "needs-you") return { kind: "question", loop };
  if (s === "answering" || d === "answer") return { color: "ok", loop };
  return { color: "accent", loop };
}

/** Non-redirected edge / comet signal role for J3Graph links. */
export function callPulseSignalColor(s?: J3AgentGraphCallState, d?: J3AgentGraphCallDirection): J3GraphColorRole {
  return s === "failed" ? "danger" : s === "answering" || d === "answer" ? "ok" : s === "needs-you" ? "violet" : "accent";
}

const edgeColor = (s?: string): J3GraphColorRole | undefined =>
  isFailed(s) ? "danger" : s === "needs-you" ? "violet" : undefined;

const LEGEND: readonly J3GraphLegendItem[] = [
  { state: "needs-you", label: "Needs you" },
  { state: "failed", label: "Failed" },
  { state: "working", label: "Working" },
  { state: "idle", label: "Idle" },
];

export interface AgentGraphCallSummary {
  readonly id: string;
  readonly agentId: string;
  readonly toolId: string;
  readonly toolName: string;
  readonly label: string;
  readonly direction: string;
  readonly state: J3AgentGraphCallState | "unknown";
  readonly stateRecorded: boolean;
  readonly duration: string;
  readonly timestamp: string;
  readonly pulsing: boolean;
}

export interface AgentGraphAgentRow {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly state: J3AgentGraphState;
  readonly stateRecorded: boolean;
  readonly model: string;
  readonly updatedAt: string;
  readonly summary: string;
  readonly attentionReason: string;
  readonly parentName: string;
  readonly attention: boolean;
  readonly needsYou: boolean;
  readonly failed: boolean;
  readonly calls: readonly AgentGraphCallSummary[];
}

export interface AgentGraphToolRow {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly state: J3AgentGraphState;
  readonly stateRecorded: boolean;
  readonly endpoint: string;
  readonly summary: string;
  readonly callCount: number;
  readonly activeCount: number;
  readonly calls: readonly AgentGraphCallSummary[];
}

export interface AgentGraphModel {
  readonly nodes: readonly J3GraphNode[];
  readonly links: readonly J3GraphLink[];
  readonly groups: readonly J3GraphGroup[];
  readonly legend: readonly J3GraphLegendItem[];
  readonly highlight: readonly J3GraphNodeId[];
  readonly nodeKindById: ReadonlyMap<string, "agent" | "tool">;
  readonly callLinkIdByCallId: ReadonlyMap<string, string>;
  readonly attentionAgents: readonly AgentGraphAgentRow[];
  readonly agentRows: readonly AgentGraphAgentRow[];
  readonly toolRows: readonly AgentGraphToolRow[];
  readonly counts: { agents: number; tools: number; needsYou: number; failed: number; working: number; activeCalls: number };
  readonly resolvedDensity: J3GraphDensity;
}

export interface BuildAgentGraphOptions {
  readonly agents?: readonly J3AgentGraphAgent[];
  readonly tools?: readonly J3AgentGraphTool[];
  readonly calls?: readonly J3AgentGraphCall[];
  readonly groups?: readonly J3AgentGraphGroup[];
  readonly filter?: J3AgentGraphFilter;
  readonly selectedId?: string;
  readonly density?: J3AgentGraphDensity;
  readonly notRecordedLabel?: string;
}

const pushMap = <T>(m: Map<string, T[]>, k: string, v: T) => {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
};

export function buildAgentGraphModel(o: BuildAgentGraphOptions): AgentGraphModel {
  const nr = formatRecordedValue(o.notRecordedLabel);
  const filter = o.filter ?? "all";
  const aMap = new Map<string, J3AgentGraphAgent>();
  for (const a of o.agents ?? []) if (a?.id && !aMap.has(a.id)) aMap.set(a.id, a);
  const tMap = new Map<string, J3AgentGraphTool>();
  for (const t of o.tools ?? []) if (t?.id && !tMap.has(t.id)) tMap.set(t.id, t);
  const uAgents = [...aMap.values()];
  const uTools = [...tMap.values()];
  const calls = (o.calls ?? []).filter((c): c is J3AgentGraphCall => Boolean(c?.agentId && c?.toolId));

  const cByA = new Map<string, AgentGraphCallSummary[]>();
  const cByT = new Map<string, AgentGraphCallSummary[]>();
  let activeCalls = 0;

  calls.forEach((c, i) => {
    const t = tMap.get(c.toolId);
    if (!aMap.has(c.agentId) || !t) return;
    const pulsing = c.pulse === true || isActiveCallState(c.state);
    if (pulsing) activeCalls += 1;
    const item: AgentGraphCallSummary = {
      id: callLinkId(c, i),
      agentId: c.agentId,
      toolId: c.toolId,
      toolName: formatRecordedValue(t.name ?? t.label, t.id),
      label: formatRecordedValue(c.label, nr),
      direction: c.direction === "call" ? "Call" : c.direction === "answer" ? "Answer" : nr,
      state: c.state ?? "unknown",
      stateRecorded: Boolean(c.state),
      duration: formatRecordedDuration(c.durationMs, nr),
      timestamp: formatRecordedValue(c.timestamp, nr),
      pulsing,
    };
    pushMap(cByA, c.agentId, item);
    pushMap(cByT, c.toolId, item);
  });

  let needsYou = 0;
  let failed = 0;
  let working = 0;
  const rows: AgentGraphAgentRow[] = uAgents.map((a) => {
    const ny = a.state === "needs-you";
    const fl = isFailed(a.state);
    if (ny) needsYou += 1;
    if (fl) failed += 1;
    if (a.state === "working") working += 1;
    const p = a.parentId ? aMap.get(a.parentId) : undefined;
    return {
      id: a.id,
      name: formatRecordedValue(a.name ?? a.label, a.id),
      role: formatRecordedValue(a.role, nr),
      state: a.state ?? "unknown",
      stateRecorded: Boolean(a.state),
      model: formatRecordedValue(a.model, nr),
      updatedAt: formatRecordedValue(a.updatedAt, nr),
      summary: formatRecordedValue(a.summary, nr),
      attentionReason: formatRecordedValue(a.attentionReason, nr),
      parentName: p ? formatRecordedValue(p.name ?? p.label, p.id) : nr,
      attention: ny || fl,
      needsYou: ny,
      failed: fl,
      calls: cByA.get(a.id) ?? [],
    };
  });

  const attentionAgents = rows.filter((r) => r.attention).sort((a, b) => Number(b.needsYou) - Number(a.needsYou));
  const rowMap = new Map(rows.map((r) => [r.id, r]));

  const visA = uAgents.filter((a) => {
    const ac = cByA.get(a.id) ?? [];
    return filter === "attention"
      ? isAttentionAgentState(a.state) || ac.some((c) => c.state === "needs-you" || c.state === "failed")
      : filter === "active"
        ? ac.some((c) => c.pulsing)
        : true;
  });
  const visAIds = new Set(visA.map((a) => a.id));

  const visTIds = new Set<string>(filter === "all" ? uTools.map((t) => t.id) : []);
  if (filter !== "all") {
    for (const c of calls) {
      if (visAIds.has(c.agentId) && tMap.has(c.toolId) && (filter !== "active" || c.pulse === true || isActiveCallState(c.state))) {
        visTIds.add(c.toolId);
      }
    }
    if (filter === "attention") for (const t of uTools) if (isAttentionAgentState(t.state)) visTIds.add(t.id);
  }
  const visT = uTools.filter((t) => visTIds.has(t.id));

  const resolvedDensity: J3GraphDensity =
    o.density === "compact" || o.density === "default" ? o.density : visA.length >= AUTO_COMPACT_AGENT_THRESHOLD ? "compact" : "default";
  const compact = resolvedDensity === "compact";
  const [nodeW, nodeH, colGap, rowGap, maxColsRow] = compact ? [172, 46, 28, 52, 6] : [216, 64, 40, 64, 4];

  const depth = new Map<string, number>();
  const kids = new Map<string, J3AgentGraphAgent[]>();
  const q: [J3AgentGraphAgent, number][] = [];
  for (const a of visA) {
    if (a.parentId && visAIds.has(a.parentId) && a.parentId !== a.id) pushMap(kids, a.parentId, a);
    else q.push([a, 0]);
  }
  while (q.length) {
    const [a, d] = q.shift()!;
    if (depth.has(a.id)) continue;
    depth.set(a.id, d);
    for (const k of kids.get(a.id) ?? []) if (!depth.has(k.id)) q.push([k, d + 1]);
  }
  for (const a of visA) if (!depth.has(a.id)) depth.set(a.id, 0);

  const tierRows: J3AgentGraphAgent[][] = [];
  const maxD = visA.length ? Math.max(...depth.values()) : -1;
  for (let d = 0; d <= maxD; d += 1) {
    const inTier = visA.filter((a) => depth.get(a.id) === d);
    if (d > 0) {
      const ord = new Map<string, number>();
      let idx = 0;
      for (const r of tierRows) for (const a of r) ord.set(a.id, idx++);
      inTier.sort((u, v) => (ord.get(u.parentId ?? "") ?? 1e9) - (ord.get(v.parentId ?? "") ?? 1e9));
    }
    for (let i = 0; i < inTier.length; i += maxColsRow) tierRows.push(inTier.slice(i, i + maxColsRow));
  }

  const maxCols = Math.max(1, ...tierRows.map((r) => r.length), Math.min(maxColsRow, visT.length));
  const canvasW = 48 + maxCols * nodeW + (maxCols - 1) * colGap;
  const rowX = (len: number) => Math.round((canvasW - (len * nodeW + Math.max(0, len - 1) * colGap)) / 2);

  const nodes: J3GraphNode[] = [];
  const nodeKindById = new Map<string, "agent" | "tool">();
  const agentCenterX = new Map<string, number>();
  let curY = 20;

  for (const row of tierRows) {
    const sx = rowX(row.length);
    row.forEach((a, col) => {
      const x = sx + col * (nodeW + colGap);
      agentCenterX.set(a.id, x + nodeW / 2);
      const ac = cByA.get(a.id) ?? [];
      const live = ac.filter((c) => c.pulsing).length;
      const meta = clean(a.summary) || [clean(a.role), clean(a.model)].filter(Boolean).join(" · ") || nr;
      nodes.push({
        id: a.id,
        label: formatRecordedValue(a.name ?? a.label, a.id),
        role: clean(a.role) || undefined,
        model: clean(a.model) || undefined,
        meta,
        state: a.state ?? "unknown",
        time: clean(a.updatedAt) || undefined,
        counts: ac.length ? `${ac.length} ${ac.length === 1 ? "tool" : "tools"}${live ? ` · ${live} live` : ""}` : undefined,
        group: a.group,
        color: a.color,
        x,
        y: curY,
        width: nodeW,
      });
      nodeKindById.set(a.id, "agent");
    });
    curY += nodeH + rowGap;
  }

  // Barycenter-order tools by the average X of their calling agents so connectors do not cross.
  const orderedTools = [...visT].sort((u, v) => {
    const avg = (tid: string) => {
      const xs = (cByT.get(tid) ?? []).map((c) => agentCenterX.get(c.agentId)).filter((x): x is number => x !== undefined);
      return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : Number.MAX_SAFE_INTEGER;
    };
    return avg(u.id) - avg(v.id);
  });

  const tChunks: J3AgentGraphTool[][] = [];
  for (let i = 0; i < orderedTools.length; i += maxColsRow) tChunks.push(orderedTools.slice(i, i + maxColsRow));

  const groups: J3GraphGroup[] = [];
  // Caller-supplied agent team groups (let J3Graph compute exact measured bounds from member ids).
  for (const g of o.groups ?? []) {
    if (!g?.id) continue;
    const members = visA.filter((a) => a.group === g.id).map((a) => a.id);
    if (members.length) {
      groups.push({ id: g.id, label: `${formatRecordedValue(g.label, g.id)} · ${members.length}`, nodes: members, color: g.color });
    }
  }

  if (tChunks.length) {
    const regionY = curY + (tierRows.length ? 36 : 0);
    let ty = regionY + 30;
    for (const row of tChunks) {
      const sx = rowX(row.length);
      row.forEach((t, col) => {
        const x = sx + col * (nodeW + colGap);
        const tc = (cByT.get(t.id) ?? []).filter((c) => visAIds.has(c.agentId));
        // Inside the Tools group, show kind/summary without repeating "Tool · ".
        const meta = clean(t.summary) || clean(t.kind) || nr;
        nodes.push({
          id: t.id,
          label: formatRecordedValue(t.name ?? t.label, t.id),
          meta,
          state: t.state ?? "unknown",
          counts: tc.length ? `${tc.length} ${tc.length === 1 ? "call" : "calls"}` : undefined,
          group: TOOLS_GROUP_ID,
          color: t.color,
          x,
          y: ty,
          width: nodeW,
        });
        nodeKindById.set(t.id, "tool");
      });
      ty += nodeH + rowGap;
    }
    groups.push({ id: TOOLS_GROUP_ID, label: `Tools · ${orderedTools.length}`, nodes: orderedTools.map((t) => t.id) });
  }

  const links: J3GraphLink[] = [];
  for (const a of visA) {
    if (a.parentId && visAIds.has(a.parentId) && a.parentId !== a.id) {
      links.push({ id: `lead:${a.parentId}->${a.id}`, from: a.parentId, to: a.id, color: edgeColor(a.state) });
    }
  }

  const callLinkIdByCallId = new Map<string, string>();
  calls.forEach((c, i) => {
    if (!visAIds.has(c.agentId) || !visTIds.has(c.toolId)) return;
    const pulsing = c.pulse === true || isActiveCallState(c.state);
    if (filter === "active" && !pulsing) return;
    const id = callLinkId(c, i);
    callLinkIdByCallId.set(id, id);
    if (c.id) callLinkIdByCallId.set(c.id, id);
    const signalColor = callPulseSignalColor(c.state, c.direction);
    links.push({
      id,
      from: c.agentId,
      to: c.toolId,
      color: c.state === "failed" ? "danger" : c.state === "needs-you" ? "violet" : pulsing ? signalColor : undefined,
      signalColor,
      pulse: pulsing,
    });
  });

  const highlight = new Set<J3GraphNodeId>();
  if (o.selectedId && nodeKindById.has(o.selectedId)) {
    highlight.add(o.selectedId);
    for (const l of links) if (l.from === o.selectedId || l.to === o.selectedId) { highlight.add(l.from); highlight.add(l.to); }
  }

  return {
    nodes,
    links,
    groups,
    legend: LEGEND,
    highlight: [...highlight],
    nodeKindById,
    callLinkIdByCallId,
    attentionAgents,
    agentRows: visA.map((a) => rowMap.get(a.id)!),
    toolRows: orderedTools.map((t) => {
      const tc = (cByT.get(t.id) ?? []).filter((c) => visAIds.has(c.agentId));
      return {
        id: t.id,
        name: formatRecordedValue(t.name ?? t.label, t.id),
        kind: formatRecordedValue(t.kind, nr),
        state: t.state ?? "unknown",
        stateRecorded: Boolean(t.state),
        endpoint: formatRecordedValue(t.endpoint, nr),
        summary: formatRecordedValue(t.summary, nr),
        callCount: tc.length,
        activeCount: tc.filter((c) => c.pulsing).length,
        calls: tc,
      };
    }),
    counts: { agents: uAgents.length, tools: uTools.length, needsYou, failed, working, activeCalls },
    resolvedDensity,
  };
}
