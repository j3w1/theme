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

export function isNeedsYouAgentState(state: string | undefined): boolean {
  return state === "needs-you";
}

export function isFailedAgentState(state: string | undefined): boolean {
  return state === "failed" || state === "error" || state === "blocked";
}

export function isAttentionAgentState(state: string | undefined): boolean {
  return isNeedsYouAgentState(state) || isFailedAgentState(state);
}

export function isActiveCallState(state: J3AgentGraphCallState | undefined): boolean {
  return state === "calling" || state === "answering";
}

export function formatRecordedValue(value: string | null | undefined, fallback = NOT_RECORDED_LABEL): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function formatRecordedDuration(ms: number | null | undefined, fallback = NOT_RECORDED_LABEL): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return fallback;
  return `${Math.round(ms)} ms`;
}

export function callLinkId(call: J3AgentGraphCall, index: number): string {
  const explicit = call.id?.trim();
  return explicit ? explicit : `call:${call.agentId}->${call.toolId}:${index}`;
}

export function callDirectionWord(direction: J3AgentGraphCallDirection | undefined, fallback = NOT_RECORDED_LABEL): string {
  if (direction === "call") return "Call";
  if (direction === "answer") return "Answer";
  return fallback;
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

export function agentStateColor(state: J3AgentGraphState | undefined): J3GraphColorRole | undefined {
  if (isNeedsYouAgentState(state)) return "warn";
  if (isFailedAgentState(state)) return "danger";
  if (state === "working") return "info";
  return undefined;
}

export interface AgentGraphCallSummary {
  readonly id: string;
  readonly agentId: string;
  readonly agentName: string;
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
  readonly groupLabel: string;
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
  readonly failedCount: number;
  readonly calls: readonly AgentGraphCallSummary[];
}

export interface AgentGraphCounts {
  readonly agents: number;
  readonly visibleAgents: number;
  readonly tools: number;
  readonly visibleTools: number;
  readonly calls: number;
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

interface PlacedRect {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

function rectsOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function buildAgentGraphModel(options: BuildAgentGraphOptions): AgentGraphModel {
  const notRecorded = formatRecordedValue(options.notRecordedLabel, NOT_RECORDED_LABEL);
  const allAgents = (options.agents ?? []).filter((a): a is J3AgentGraphAgent => Boolean(a && a.id));
  const allTools = (options.tools ?? []).filter((t): t is J3AgentGraphTool => Boolean(t && t.id));
  const allCalls = (options.calls ?? []).filter((c): c is J3AgentGraphCall => Boolean(c && c.agentId && c.toolId));
  const inputGroups = (options.groups ?? []).filter((g): g is J3AgentGraphGroup => Boolean(g && g.id));
  const filter = options.filter ?? "all";

  const agentById = new Map<string, J3AgentGraphAgent>();
  for (const agent of allAgents) {
    if (!agentById.has(agent.id)) agentById.set(agent.id, agent);
  }
  const uniqueAgents = [...agentById.values()];

  const toolById = new Map<string, J3AgentGraphTool>();
  for (const tool of allTools) {
    if (!toolById.has(tool.id)) toolById.set(tool.id, tool);
  }
  const uniqueTools = [...toolById.values()];

  const groupLabelById = new Map<string, string>();
  for (const g of inputGroups) groupLabelById.set(g.id, g.label);

  const callSummaries: AgentGraphCallSummary[] = [];
  const callsByAgent = new Map<string, AgentGraphCallSummary[]>();
  const callsByTool = new Map<string, AgentGraphCallSummary[]>();

  allCalls.forEach((call, index) => {
    const agent = agentById.get(call.agentId);
    const tool = toolById.get(call.toolId);
    if (!agent || !tool) return;
    const id = callLinkId(call, index);
    const summary: AgentGraphCallSummary = {
      id,
      agentId: call.agentId,
      agentName: formatRecordedValue(agent.name ?? agent.label, agent.id),
      toolId: call.toolId,
      toolName: formatRecordedValue(tool.name ?? tool.label, tool.id),
      label: formatRecordedValue(call.label, notRecorded),
      direction: callDirectionWord(call.direction, notRecorded),
      state: call.state ?? "unknown",
      stateRecorded: Boolean(call.state),
      duration: formatRecordedDuration(call.durationMs, notRecorded),
      timestamp: formatRecordedValue(call.timestamp, notRecorded),
      pulsing: call.pulse === true || isActiveCallState(call.state),
    };
    callSummaries.push(summary);
    const aList = callsByAgent.get(call.agentId);
    if (aList) aList.push(summary);
    else callsByAgent.set(call.agentId, [summary]);
    const tList = callsByTool.get(call.toolId);
    if (tList) tList.push(summary);
    else callsByTool.set(call.toolId, [summary]);
  });

  let needsYouCount = 0;
  let failedCount = 0;
  let workingCount = 0;
  const activeCallCount = callSummaries.filter((c) => c.pulsing).length;

  const allAgentRows: AgentGraphAgentRow[] = uniqueAgents.map((agent) => {
    const recordedState = agent.state;
    const state: J3AgentGraphState = recordedState ?? "unknown";
    const needsYou = isNeedsYouAgentState(recordedState);
    const failed = isFailedAgentState(recordedState);
    if (needsYou) needsYouCount += 1;
    if (failed) failedCount += 1;
    if (recordedState === "working") workingCount += 1;
    const parent = agent.parentId ? agentById.get(agent.parentId) : undefined;
    const parentName = parent ? formatRecordedValue(parent.name ?? parent.label, parent.id) : notRecorded;
    const groupLabel = agent.group ? (groupLabelById.get(agent.group) ?? agent.group) : notRecorded;
    return {
      id: agent.id,
      name: formatRecordedValue(agent.name ?? agent.label, agent.id),
      role: formatRecordedValue(agent.role, notRecorded),
      state,
      stateRecorded: Boolean(recordedState),
      model: formatRecordedValue(agent.model, notRecorded),
      updatedAt: formatRecordedValue(agent.updatedAt, notRecorded),
      summary: formatRecordedValue(agent.summary, notRecorded),
      attentionReason: formatRecordedValue(agent.attentionReason, notRecorded),
      parentName,
      groupLabel,
      attention: needsYou || failed,
      needsYou,
      failed,
      calls: callsByAgent.get(agent.id) ?? [],
    };
  });

  const attentionAgents = allAgentRows
    .filter((row) => row.attention)
    .sort((a, b) => Number(b.needsYou) - Number(a.needsYou));

  const agentHasAttentionCall = (agentId: string): boolean =>
    (callsByAgent.get(agentId) ?? []).some((c) => c.state === "needs-you" || c.state === "failed");

  const agentHasActiveCall = (agentId: string): boolean =>
    (callsByAgent.get(agentId) ?? []).some((c) => c.pulsing);

  const visibleAgents = uniqueAgents.filter((agent) => {
    if (filter === "attention") {
      return isAttentionAgentState(agent.state) || agentHasAttentionCall(agent.id);
    }
    if (filter === "active") {
      return agentHasActiveCall(agent.id);
    }
    return true;
  });
  const visibleAgentIds = new Set(visibleAgents.map((a) => a.id));

  const visibleCalls = allCalls.filter((call) => {
    if (!visibleAgentIds.has(call.agentId) || !toolById.has(call.toolId)) return false;
    if (filter === "active") return call.pulse === true || isActiveCallState(call.state);
    return true;
  });

  const visibleToolIds = new Set<string>();
  if (filter === "all") {
    for (const tool of uniqueTools) visibleToolIds.add(tool.id);
  } else {
    for (const call of visibleCalls) visibleToolIds.add(call.toolId);
    if (filter === "attention") {
      for (const tool of uniqueTools) {
        if (isAttentionAgentState(tool.state)) visibleToolIds.add(tool.id);
      }
    }
  }
  const visibleTools = uniqueTools.filter((tool) => visibleToolIds.has(tool.id));

  const agentRowById = new Map(allAgentRows.map((r) => [r.id, r]));
  const visibleAgentRows = visibleAgents.map((a) => agentRowById.get(a.id)!);

  const visibleToolRows: AgentGraphToolRow[] = visibleTools.map((tool) => {
    const tCalls = (callsByTool.get(tool.id) ?? []).filter((c) => visibleAgentIds.has(c.agentId));
    return {
      id: tool.id,
      name: formatRecordedValue(tool.name ?? tool.label, tool.id),
      kind: formatRecordedValue(tool.kind, notRecorded),
      state: tool.state ?? "unknown",
      stateRecorded: Boolean(tool.state),
      endpoint: formatRecordedValue(tool.endpoint, notRecorded),
      summary: formatRecordedValue(tool.summary, notRecorded),
      callCount: tCalls.length,
      activeCount: tCalls.filter((c) => c.pulsing).length,
      failedCount: tCalls.filter((c) => c.state === "failed").length,
      calls: tCalls,
    };
  });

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
  const padX = 24;
  const padY = 20;

  // Compute hierarchy depth for visible agents (cycle-safe BFS).
  const depthById = new Map<string, number>();
  const childrenByParent = new Map<string, J3AgentGraphAgent[]>();
  const roots: J3AgentGraphAgent[] = [];

  for (const agent of visibleAgents) {
    if (agent.parentId && visibleAgentIds.has(agent.parentId) && agent.parentId !== agent.id) {
      const list = childrenByParent.get(agent.parentId);
      if (list) list.push(agent);
      else childrenByParent.set(agent.parentId, [agent]);
    } else {
      roots.push(agent);
    }
  }

  const queue: { agent: J3AgentGraphAgent; depth: number }[] = roots.map((agent) => ({ agent, depth: 0 }));
  while (queue.length > 0) {
    const { agent, depth } = queue.shift()!;
    if (depthById.has(agent.id)) continue;
    depthById.set(agent.id, depth);
    for (const child of childrenByParent.get(agent.id) ?? []) {
      if (!depthById.has(child.id)) {
        queue.push({ agent: child, depth: depth + 1 });
      }
    }
  }
  // Any disconnected cycle member goes to depth 0.
  for (const agent of visibleAgents) {
    if (!depthById.has(agent.id)) depthById.set(agent.id, 0);
  }

  const maxDepth = visibleAgents.length ? Math.max(...depthById.values()) : -1;
  const tierRows: J3AgentGraphAgent[][] = [];
  for (let d = 0; d <= maxDepth; d += 1) {
    const inTier = visibleAgents.filter((a) => depthById.get(a.id) === d);
    // Keep siblings under the same parent together, preserving input order.
    const parentOrder = new Map<string, number>();
    if (d > 0) {
      let idx = 0;
      for (const prevRow of tierRows) {
        for (const a of prevRow) {
          parentOrder.set(a.id, idx++);
        }
      }
      inTier.sort((a, b) => {
        const pa = a.parentId ? (parentOrder.get(a.parentId) ?? Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER;
        const pb = b.parentId ? (parentOrder.get(b.parentId) ?? Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }
    for (let i = 0; i < inTier.length; i += maxPerRow) {
      tierRows.push(inTier.slice(i, i + maxPerRow));
    }
  }

  const toolRowsChunked: J3AgentGraphTool[][] = [];
  for (let i = 0; i < visibleTools.length; i += maxPerRow) {
    toolRowsChunked.push(visibleTools.slice(i, i + maxPerRow));
  }

  const maxCols = Math.max(
    1,
    ...tierRows.map((r) => r.length),
    ...toolRowsChunked.map((r) => r.length),
  );
  const canvasWidth = padX * 2 + maxCols * nodeW + Math.max(0, maxCols - 1) * colGap;

  const placedNodes: J3GraphNode[] = [];
  const placedRects: PlacedRect[] = [];
  const nodeKindById = new Map<string, "agent" | "tool">();

  let curY = padY;
  for (const row of tierRows) {
    const rowWidth = row.length * nodeW + Math.max(0, row.length - 1) * colGap;
    const startX = Math.round((canvasWidth - rowWidth) / 2);
    row.forEach((agent, colIndex) => {
      const x = startX + colIndex * (nodeW + colGap);
      const y = curY;
      const aCalls = callsByAgent.get(agent.id) ?? [];
      const activeCallsForAgent = aCalls.filter((c) => c.pulsing).length;
      const counts =
        aCalls.length > 0
          ? activeCallsForAgent > 0
            ? `${aCalls.length} ${aCalls.length === 1 ? "tool" : "tools"} · ${activeCallsForAgent} live`
            : `${aCalls.length} ${aCalls.length === 1 ? "tool" : "tools"}`
          : undefined;
      const meta = agent.summary
        ? agent.summary
        : [agent.role, agent.model].filter(Boolean).join(" · ") || notRecorded;
      placedNodes.push({
        id: agent.id,
        label: formatRecordedValue(agent.name ?? agent.label, agent.id),
        role: agent.role,
        model: agent.model,
        meta,
        state: agent.state ?? "unknown",
        time: agent.updatedAt,
        counts,
        group: agent.group,
        color: agent.color ?? agentStateColor(agent.state),
        x,
        y,
        width: nodeW,
      });
      placedRects.push({ id: agent.id, x, y, w: nodeW, h: nodeH });
      nodeKindById.set(agent.id, "agent");
    });
    curY += nodeH + rowGap;
  }

  const graphGroups: J3GraphGroup[] = [];

  // Optional agent groups: emit only when members form a clean non-overlapping region.
  if (inputGroups.length > 0 && visibleAgents.length > 0) {
    const rectById = new Map(placedRects.map((r) => [r.id, r]));
    for (const g of inputGroups) {
      const members = visibleAgents.filter((a) => a.group === g.id);
      if (members.length < 2) continue;
      const memberRects = members.map((m) => rectById.get(m.id)).filter((r): r is PlacedRect => Boolean(r));
      if (memberRects.length < 2) continue;
      const memberIds = new Set(memberRects.map((r) => r.id));
      const pad = 10;
      const header = 24;
      const minX = Math.min(...memberRects.map((r) => r.x)) - pad;
      const minY = Math.min(...memberRects.map((r) => r.y)) - header;
      const maxX = Math.max(...memberRects.map((r) => r.x + r.w)) + pad;
      const maxY = Math.max(...memberRects.map((r) => r.y + r.h)) + pad;
      const box = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
      const collides = placedRects.some((r) => !memberIds.has(r.id) && rectsOverlap(box, r));
      if (!collides) {
        graphGroups.push({
          id: g.id,
          label: `${g.label} · ${members.length}`,
          x: box.x,
          y: box.y,
          width: box.w,
          height: box.h,
          color: g.color,
        });
      }
    }
  }

  // Tools tier below agents, inside a dedicated "Tools" region.
  if (toolRowsChunked.length > 0) {
    const toolsCorridor = tierRows.length > 0 ? 28 : 0;
    const regionHeaderH = 28;
    const regionPad = 12;
    const toolsRegionY = curY + toolsCorridor;
    let toolY = toolsRegionY + regionHeaderH;
    const toolRects: PlacedRect[] = [];

    for (const row of toolRowsChunked) {
      const rowWidth = row.length * nodeW + Math.max(0, row.length - 1) * colGap;
      const startX = Math.round((canvasWidth - rowWidth) / 2);
      row.forEach((tool, colIndex) => {
        const x = startX + colIndex * (nodeW + colGap);
        const y = toolY;
        const tCalls = (callsByTool.get(tool.id) ?? []).filter((c) => visibleAgentIds.has(c.agentId));
        const counts =
          tCalls.length > 0 ? `${tCalls.length} ${tCalls.length === 1 ? "call" : "calls"}` : undefined;
        const meta = tool.summary
          ? tool.summary
          : tool.kind
            ? `Tool · ${tool.kind}`
            : `Tool · ${notRecorded}`;
        const hasFailedCall = tCalls.some((c) => c.state === "failed");
        placedNodes.push({
          id: tool.id,
          label: formatRecordedValue(tool.name ?? tool.label, tool.id),
          meta,
          state: tool.state ?? "unknown",
          counts,
          group: TOOLS_GROUP_ID,
          color: tool.color ?? (hasFailedCall ? "danger" : agentStateColor(tool.state)),
          x,
          y,
          width: nodeW,
        });
        toolRects.push({ id: tool.id, x, y, w: nodeW, h: nodeH });
        nodeKindById.set(tool.id, "tool");
      });
      toolY += nodeH + rowGap;
    }

    const minX = Math.min(...toolRects.map((r) => r.x)) - regionPad;
    const maxX = Math.max(...toolRects.map((r) => r.x + r.w)) + regionPad;
    const maxY = Math.max(...toolRects.map((r) => r.y + r.h)) + regionPad;
    graphGroups.push({
      id: TOOLS_GROUP_ID,
      label: `Tools · ${visibleTools.length}`,
      x: minX,
      y: toolsRegionY,
      width: maxX - minX,
      height: maxY - toolsRegionY,
    });
  }

  // Build links: hierarchy first, then agent -> tool calls.
  const links: J3GraphLink[] = [];
  for (const agent of visibleAgents) {
    if (agent.parentId && visibleAgentIds.has(agent.parentId) && agent.parentId !== agent.id) {
      links.push({
        id: `lead:${agent.parentId}->${agent.id}`,
        from: agent.parentId,
        to: agent.id,
        color: agentStateColor(agent.state),
      });
    }
  }

  const callLinkIdByCallId = new Map<string, string>();
  const showAllCallLabels = visibleAgents.length < AUTO_COMPACT_AGENT_THRESHOLD;

  allCalls.forEach((call, index) => {
    if (!visibleAgentIds.has(call.agentId) || !visibleToolIds.has(call.toolId)) return;
    if (filter === "active" && !(call.pulse === true || isActiveCallState(call.state))) return;
    const id = callLinkId(call, index);
    callLinkIdByCallId.set(id, id);
    if (call.id) callLinkIdByCallId.set(call.id, id);
    const pulsing = call.pulse === true || isActiveCallState(call.state);
    const signalColor = callPulseSignalColor(call.state, call.direction);
    const edgeColor: J3GraphColorRole | undefined =
      call.state === "failed"
        ? "danger"
        : call.state === "needs-you"
          ? "warn"
          : pulsing
            ? signalColor
            : undefined;
    const shouldLabel = showAllCallLabels || pulsing || call.state === "failed" || call.state === "needs-you";
    const edgeLabel = shouldLabel && call.label?.trim() ? call.label.trim() : undefined;
    links.push({
      id,
      from: call.agentId,
      to: call.toolId,
      label: edgeLabel,
      color: edgeColor,
      signalColor,
      pulse: pulsing,
    });
  });

  // Selection highlight: selected node + directly linked agents/tools/parents.
  const highlightSet = new Set<J3GraphNodeId>();
  if (options.selectedId && nodeKindById.has(options.selectedId)) {
    highlightSet.add(options.selectedId);
    for (const link of links) {
      if (link.from === options.selectedId || link.to === options.selectedId) {
        highlightSet.add(link.from);
        highlightSet.add(link.to);
      }
    }
  }

  const legend: J3GraphLegendItem[] = [
    { state: "needs-you", label: "Needs you" },
    { state: "failed", label: "Failed" },
    { state: "working", label: "Working" },
    { state: "idle", label: "Idle" },
  ];

  return {
    nodes: placedNodes,
    links,
    groups: graphGroups,
    legend,
    highlight: [...highlightSet],
    nodeKindById,
    callLinkIdByCallId,
    attentionAgents,
    agentRows: visibleAgentRows,
    toolRows: visibleToolRows,
    counts: {
      agents: uniqueAgents.length,
      visibleAgents: visibleAgents.length,
      tools: uniqueTools.length,
      visibleTools: visibleTools.length,
      calls: callSummaries.length,
      needsYou: needsYouCount,
      failed: failedCount,
      working: workingCount,
      activeCalls: activeCallCount,
    },
    resolvedDensity,
  };
}
