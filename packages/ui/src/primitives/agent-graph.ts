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
} from "../metadata/graph";

export const NOT_RECORDED_LABEL = "Not recorded";
export const TOOLS_GROUP_ID = "__j3_agent_graph_tools__";
export const AUTO_COMPACT_AGENT_THRESHOLD = 12;

export const isNeedsYouAgentState = (s?: string) => s === "needs-you";
export const isFailedAgentState = (s?: string) => s === "failed" || s === "error" || s === "blocked";
export const isAttentionAgentState = (s?: string) => isNeedsYouAgentState(s) || isFailedAgentState(s);
export const isActiveCallState = (s?: J3AgentGraphCallState) => s === "calling" || s === "answering";

export function formatRecordedValue(value: string | null | undefined, fallback = NOT_RECORDED_LABEL): string {
  const s = typeof value === "string" ? value.trim() : "";
  return s || fallback;
}

export function formatRecordedDuration(ms: number | null | undefined, fallback = NOT_RECORDED_LABEL): string {
  return typeof ms === "number" && Number.isFinite(ms) && ms >= 0 ? `${Math.round(ms)} ms` : fallback;
}

export function callLinkId(call: J3AgentGraphCall, index: number): string {
  return call.id?.trim() || `call:${call.agentId}->${call.toolId}:${index}`;
}

export function callPulseSignalColor(
  state: J3AgentGraphCallState | undefined,
  direction: J3AgentGraphCallDirection | undefined,
): J3GraphColorRole {
  if (state === "failed") return "danger";
  if (state === "needs-you") return "warn";
  if (state === "answering" || direction === "answer") return "ok";
  if (state === "calling" || direction === "call") return "info";
  return "accent";
}

function edgeStateColor(state?: string): J3GraphColorRole | undefined {
  if (isNeedsYouAgentState(state)) return "warn";
  if (isFailedAgentState(state)) return "danger";
  if (state === "working") return "info";
  return undefined;
}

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

export interface AgentGraphCounts {
  readonly agents: number;
  readonly tools: number;
  readonly needsYou: number;
  readonly failed: number;
  readonly working: number;
  readonly activeCalls: number;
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
  readonly counts: AgentGraphCounts;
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

export function buildAgentGraphModel(options: BuildAgentGraphOptions): AgentGraphModel {
  const nr = formatRecordedValue(options.notRecordedLabel, NOT_RECORDED_LABEL);
  const filter = options.filter ?? "all";

  const agentById = new Map<string, J3AgentGraphAgent>();
  for (const a of options.agents ?? []) if (a?.id && !agentById.has(a.id)) agentById.set(a.id, a);
  const uniqueAgents = [...agentById.values()];

  const toolById = new Map<string, J3AgentGraphTool>();
  for (const t of options.tools ?? []) if (t?.id && !toolById.has(t.id)) toolById.set(t.id, t);
  const uniqueTools = [...toolById.values()];

  const allCalls = (options.calls ?? []).filter((c): c is J3AgentGraphCall => Boolean(c?.agentId && c?.toolId));
  const callsByAgent = new Map<string, AgentGraphCallSummary[]>();
  const callsByTool = new Map<string, AgentGraphCallSummary[]>();
  let activeCalls = 0;

  allCalls.forEach((call, index) => {
    const tool = toolById.get(call.toolId);
    if (!agentById.has(call.agentId) || !tool) return;
    const pulsing = call.pulse === true || isActiveCallState(call.state);
    if (pulsing) activeCalls += 1;
    const item: AgentGraphCallSummary = {
      id: callLinkId(call, index),
      agentId: call.agentId,
      toolId: call.toolId,
      toolName: formatRecordedValue(tool.name ?? tool.label, tool.id),
      label: formatRecordedValue(call.label, nr),
      direction: call.direction === "call" ? "Call" : call.direction === "answer" ? "Answer" : nr,
      state: call.state ?? "unknown",
      stateRecorded: Boolean(call.state),
      duration: formatRecordedDuration(call.durationMs, nr),
      timestamp: formatRecordedValue(call.timestamp, nr),
      pulsing,
    };
    (callsByAgent.get(call.agentId) ?? callsByAgent.set(call.agentId, []).get(call.agentId)!).push(item);
    (callsByTool.get(call.toolId) ?? callsByTool.set(call.toolId, []).get(call.toolId)!).push(item);
  });

  let needsYou = 0;
  let failed = 0;
  let working = 0;

  const allAgentRows: AgentGraphAgentRow[] = uniqueAgents.map((a) => {
    const ny = isNeedsYouAgentState(a.state);
    const fl = isFailedAgentState(a.state);
    if (ny) needsYou += 1;
    if (fl) failed += 1;
    if (a.state === "working") working += 1;
    const parent = a.parentId ? agentById.get(a.parentId) : undefined;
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
      parentName: parent ? formatRecordedValue(parent.name ?? parent.label, parent.id) : nr,
      attention: ny || fl,
      needsYou: ny,
      failed: fl,
      calls: callsByAgent.get(a.id) ?? [],
    };
  });

  const attentionAgents = allAgentRows.filter((r) => r.attention).sort((a, b) => Number(b.needsYou) - Number(a.needsYou));
  const rowById = new Map(allAgentRows.map((r) => [r.id, r]));

  const visibleAgents = uniqueAgents.filter((a) => {
    const ac = callsByAgent.get(a.id) ?? [];
    if (filter === "attention") return isAttentionAgentState(a.state) || ac.some((c) => c.state === "needs-you" || c.state === "failed");
    if (filter === "active") return ac.some((c) => c.pulsing);
    return true;
  });
  const visAgentIds = new Set(visibleAgents.map((a) => a.id));

  const visToolIds = new Set<string>();
  if (filter === "all") {
    for (const t of uniqueTools) visToolIds.add(t.id);
  } else {
    for (const c of allCalls) {
      if (!visAgentIds.has(c.agentId) || !toolById.has(c.toolId)) continue;
      if (filter === "active" && !(c.pulse === true || isActiveCallState(c.state))) continue;
      visToolIds.add(c.toolId);
    }
    if (filter === "attention") {
      for (const t of uniqueTools) if (isAttentionAgentState(t.state)) visToolIds.add(t.id);
    }
  }
  const visibleTools = uniqueTools.filter((t) => visToolIds.has(t.id));

  const resolvedDensity: J3GraphDensity =
    options.density === "compact" || options.density === "default"
      ? options.density
      : visibleAgents.length >= AUTO_COMPACT_AGENT_THRESHOLD
        ? "compact"
        : "default";
  const compact = resolvedDensity === "compact";
  const nodeW = compact ? 172 : 216;
  const nodeH = compact ? 46 : 64;
  const colGap = compact ? 28 : 36;
  const rowGap = compact ? 48 : 56;
  const maxPerRow = compact ? 6 : 4;

  // Cycle-safe BFS depth assignment for hierarchy tiers.
  const depthById = new Map<string, number>();
  const childrenByParent = new Map<string, J3AgentGraphAgent[]>();
  const queue: { a: J3AgentGraphAgent; d: number }[] = [];
  for (const a of visibleAgents) {
    if (a.parentId && visAgentIds.has(a.parentId) && a.parentId !== a.id) {
      (childrenByParent.get(a.parentId) ?? childrenByParent.set(a.parentId, []).get(a.parentId)!).push(a);
    } else {
      queue.push({ a, d: 0 });
    }
  }
  while (queue.length) {
    const { a, d } = queue.shift()!;
    if (depthById.has(a.id)) continue;
    depthById.set(a.id, d);
    for (const c of childrenByParent.get(a.id) ?? []) if (!depthById.has(c.id)) queue.push({ a: c, d: d + 1 });
  }
  for (const a of visibleAgents) if (!depthById.has(a.id)) depthById.set(a.id, 0);

  const maxDepth = visibleAgents.length ? Math.max(...depthById.values()) : -1;
  const tierRows: J3AgentGraphAgent[][] = [];
  for (let d = 0; d <= maxDepth; d += 1) {
    const inTier = visibleAgents.filter((a) => depthById.get(a.id) === d);
    if (d > 0) {
      const order = new Map<string, number>();
      let idx = 0;
      for (const prev of tierRows) for (const a of prev) order.set(a.id, idx++);
      inTier.sort((u, v) => (order.get(u.parentId ?? "") ?? 1e9) - (order.get(v.parentId ?? "") ?? 1e9));
    }
    for (let i = 0; i < inTier.length; i += maxPerRow) tierRows.push(inTier.slice(i, i + maxPerRow));
  }

  const toolChunks: J3AgentGraphTool[][] = [];
  for (let i = 0; i < visibleTools.length; i += maxPerRow) toolChunks.push(visibleTools.slice(i, i + maxPerRow));

  const maxCols = Math.max(1, ...tierRows.map((r) => r.length), ...toolChunks.map((r) => r.length));
  const canvasW = 48 + maxCols * nodeW + Math.max(0, maxCols - 1) * colGap;

  const nodes: J3GraphNode[] = [];
  const nodeKindById = new Map<string, "agent" | "tool">();
  let curY = 20;

  for (const row of tierRows) {
    const startX = Math.round((canvasW - (row.length * nodeW + Math.max(0, row.length - 1) * colGap)) / 2);
    row.forEach((a, col) => {
      const ac = callsByAgent.get(a.id) ?? [];
      const live = ac.filter((c) => c.pulsing).length;
      const counts = ac.length
        ? `${ac.length} ${ac.length === 1 ? "tool" : "tools"}${live ? ` · ${live} live` : ""}`
        : undefined;
      nodes.push({
        id: a.id,
        label: formatRecordedValue(a.name ?? a.label, a.id),
        role: a.role,
        model: a.model,
        meta: a.summary || [a.role, a.model].filter(Boolean).join(" · ") || nr,
        state: a.state ?? "unknown",
        time: a.updatedAt,
        counts,
        group: a.group,
        color: a.color,
        x: startX + col * (nodeW + colGap),
        y: curY,
        width: nodeW,
      });
      nodeKindById.set(a.id, "agent");
    });
    curY += nodeH + rowGap;
  }

  const groups: J3GraphGroup[] = [];
  if (toolChunks.length) {
    const regionY = curY + (tierRows.length ? 28 : 0);
    let toolY = regionY + 28;
    let minX = Infinity;
    let maxX = -Infinity;
    for (const row of toolChunks) {
      const startX = Math.round((canvasW - (row.length * nodeW + Math.max(0, row.length - 1) * colGap)) / 2);
      row.forEach((t, col) => {
        const x = startX + col * (nodeW + colGap);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x + nodeW);
        const tc = (callsByTool.get(t.id) ?? []).filter((c) => visAgentIds.has(c.agentId));
        nodes.push({
          id: t.id,
          label: formatRecordedValue(t.name ?? t.label, t.id),
          meta: t.summary || `Tool · ${t.kind || nr}`,
          state: t.state ?? "unknown",
          counts: tc.length ? `${tc.length} ${tc.length === 1 ? "call" : "calls"}` : undefined,
          group: TOOLS_GROUP_ID,
          color: t.color,
          x,
          y: toolY,
          width: nodeW,
        });
        nodeKindById.set(t.id, "tool");
      });
      toolY += nodeH + rowGap;
    }
    groups.push({
      id: TOOLS_GROUP_ID,
      label: `Tools · ${visibleTools.length}`,
      x: minX - 12,
      y: regionY,
      width: maxX - minX + 24,
      height: toolY - rowGap - regionY + 12,
    });
  }

  const links: J3GraphLink[] = [];
  for (const a of visibleAgents) {
    if (a.parentId && visAgentIds.has(a.parentId) && a.parentId !== a.id) {
      links.push({ id: `lead:${a.parentId}->${a.id}`, from: a.parentId, to: a.id, color: edgeStateColor(a.state) });
    }
  }

  const callLinkIdByCallId = new Map<string, string>();
  const showAllLabels = visibleAgents.length < AUTO_COMPACT_AGENT_THRESHOLD;
  allCalls.forEach((call, index) => {
    if (!visAgentIds.has(call.agentId) || !visToolIds.has(call.toolId)) return;
    const pulsing = call.pulse === true || isActiveCallState(call.state);
    if (filter === "active" && !pulsing) return;
    const id = callLinkId(call, index);
    callLinkIdByCallId.set(id, id);
    if (call.id) callLinkIdByCallId.set(call.id, id);
    const signalColor = callPulseSignalColor(call.state, call.direction);
    const color =
      call.state === "failed" ? "danger" : call.state === "needs-you" ? "warn" : pulsing ? signalColor : undefined;
    links.push({
      id,
      from: call.agentId,
      to: call.toolId,
      label: (showAllLabels || pulsing || call.state === "failed" || call.state === "needs-you") ? call.label?.trim() || undefined : undefined,
      color,
      signalColor,
      pulse: pulsing,
    });
  });

  const highlight = new Set<J3GraphNodeId>();
  if (options.selectedId && nodeKindById.has(options.selectedId)) {
    highlight.add(options.selectedId);
    for (const l of links) {
      if (l.from === options.selectedId || l.to === options.selectedId) {
        highlight.add(l.from);
        highlight.add(l.to);
      }
    }
  }

  const toolRows: AgentGraphToolRow[] = visibleTools.map((t) => {
    const tc = (callsByTool.get(t.id) ?? []).filter((c) => visAgentIds.has(c.agentId));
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
  });

  return {
    nodes,
    links,
    groups,
    legend: [
      { state: "needs-you", label: "Needs you" },
      { state: "failed", label: "Failed" },
      { state: "working", label: "Working" },
      { state: "idle", label: "Idle" },
    ],
    highlight: [...highlight],
    nodeKindById,
    callLinkIdByCallId,
    attentionAgents,
    agentRows: visibleAgents.map((a) => rowById.get(a.id)!),
    toolRows,
    counts: { agents: uniqueAgents.length, tools: uniqueTools.length, needsYou, failed, working, activeCalls },
    resolvedDensity,
  };
}
