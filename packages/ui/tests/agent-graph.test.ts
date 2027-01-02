import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UI, {
  J3AgentGraph,
  J3Graph,
  type J3AgentGraphAgent,
  type J3AgentGraphCall,
  type J3AgentGraphTool,
} from "../src/index";
import {
  buildAgentGraphModel,
  formatRecordedDuration,
  formatRecordedValue,
  NOT_RECORDED_LABEL,
} from "../src/primitives/agent-graph";
import { computeGraphCoords, computeGraphEdges, computeGraphRegions } from "../src/primitives/graph";

function createFleet(count: number): {
  agents: J3AgentGraphAgent[];
  tools: J3AgentGraphTool[];
  calls: J3AgentGraphCall[];
} {
  const tools: J3AgentGraphTool[] = [
    { id: "t-git", name: "Git CLI", kind: "cli", state: "ok" },
    { id: "t-ci", name: "GitHub CI", kind: "api", state: "working" },
    { id: "t-browser", name: "Chromium", kind: "browser", state: "failed" },
    { id: "t-search", name: "Code search", kind: "index", state: "ok" },
    { id: "t-mail", name: "Orca mail", kind: "ipc", state: "ok" },
  ];
  const agents: J3AgentGraphAgent[] = [
    { id: "director", name: "Director", role: "Director", model: "opus-5-5", state: "working", updatedAt: "16:20" },
  ];
  const leadCount = Math.min(5, Math.max(1, count - 1));
  for (let i = 0; i < leadCount; i += 1) {
    agents.push({
      id: `lead-${i + 1}`,
      name: `Lead ${i + 1}`,
      role: "Lead",
      model: "opus-5-5",
      state: i === 1 ? "needs-you" : "working",
      parentId: "director",
      updatedAt: "16:19",
      attentionReason: i === 1 ? "Confirm release tag" : undefined,
    });
  }
  for (let i = agents.length; i < count; i += 1) {
    const idx = i - leadCount;
    agents.push({
      id: `agent-${idx}`,
      name: `Agent ${idx}`,
      role: idx % 2 === 0 ? "Scout" : "Builder",
      model: idx % 3 === 0 ? undefined : "gemini-4-neon",
      state: idx === 3 ? "failed" : idx === 7 ? "needs-you" : idx % 4 === 0 ? "working" : "idle",
      parentId: `lead-${(idx % leadCount) + 1}`,
      updatedAt: idx % 4 === 0 ? undefined : "16:18",
      attentionReason: idx === 3 ? "Exit code 1" : idx === 7 ? "Approve card" : undefined,
    });
  }
  const calls: J3AgentGraphCall[] = [
    { id: "c1", agentId: "lead-1", toolId: "t-git", label: "diff", direction: "call", state: "calling", durationMs: 32 },
    { id: "c2", agentId: "lead-1", toolId: "t-ci", label: "checks", direction: "answer", state: "answering", durationMs: 140 },
    { id: "c3", agentId: "agent-3", toolId: "t-browser", label: "capture", direction: "call", state: "failed", durationMs: 30000 },
    { id: "c4", agentId: "agent-7", toolId: "t-mail", label: "card", direction: "call", state: "needs-you" },
  ];
  return { agents, tools, calls };
}

describe("J3AgentGraph primitives and layout", () => {
  it("formats missing values as Not recorded and never invents telemetry", () => {
    expect(formatRecordedValue(undefined)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedValue("   ")).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedValue("opus-5-5")).toBe("opus-5-5");
    expect(formatRecordedDuration(undefined)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(Number.NaN)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(-5)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(42.6)).toBe("43 ms");

    const model = buildAgentGraphModel({
      agents: [{ id: "bare-agent" }],
      tools: [{ id: "bare-tool" }],
      calls: [{ agentId: "bare-agent", toolId: "bare-tool" }],
    });
    expect(model.agentRows[0]).toMatchObject({
      id: "bare-agent",
      name: "bare-agent",
      role: "Not recorded",
      state: "unknown",
      stateRecorded: false,
      model: "Not recorded",
      updatedAt: "Not recorded",
      summary: "Not recorded",
      attentionReason: "Not recorded",
      parentName: "Not recorded",
    });
    expect(model.agentRows[0].calls[0]).toMatchObject({
      label: "Not recorded",
      direction: "Not recorded",
      state: "unknown",
      stateRecorded: false,
      duration: "Not recorded",
      timestamp: "Not recorded",
    });
    expect(model.toolRows[0]).toMatchObject({
      id: "bare-tool",
      name: "bare-tool",
      kind: "Not recorded",
      state: "unknown",
      stateRecorded: false,
      endpoint: "Not recorded",
      summary: "Not recorded",
    });
  });

  it("reuses #1163 shared curved trunks for parent-child and multi-tool links", () => {
    const model = buildAgentGraphModel({
      agents: [
        { id: "dir", name: "Director", state: "working" },
        { id: "l1", name: "Lead 1", state: "working", parentId: "dir" },
        { id: "l2", name: "Lead 2", state: "needs-you", parentId: "dir" },
        { id: "l3", name: "Lead 3", state: "failed", parentId: "dir" },
      ],
      tools: [
        { id: "git", name: "Git", kind: "cli", state: "ok" },
        { id: "ci", name: "CI", kind: "api", state: "working" },
      ],
      calls: [
        { id: "call-1", agentId: "l1", toolId: "git", direction: "call", state: "calling" },
        { id: "call-2", agentId: "l1", toolId: "ci", direction: "answer", state: "answering" },
      ],
    });

    const coords = computeGraphCoords({
      nodes: [...model.nodes],
      groups: [...model.groups],
      nodePlacements: new Map(),
      groupPlacements: new Map(),
      dimensions: [],
      compact: model.resolvedDensity === "compact",
      fixed: true,
      custom: false,
      narrow: false,
      coarse: false,
    });
    const regions = computeGraphRegions({
      groups: [...model.groups],
      coords,
      groupPlacements: new Map(),
      compact: model.resolvedDensity === "compact",
      fixed: true,
      custom: false,
    });
    const edges = computeGraphEdges([...model.links], coords, regions);

    const leadEdges = edges.filter((e) => e.link.from === "dir");
    expect(leadEdges).toHaveLength(3);
    expect(leadEdges.every((e) => e.trunk === true)).toBe(true);

    const toolEdges = edges.filter((e) => e.link.from === "l1");
    expect(toolEdges).toHaveLength(2);
    expect(toolEdges.every((e) => e.trunk === true)).toBe(true);
  });

  it("stays readable with 30 agents in auto density with zero overlapping node boxes", () => {
    const fleet = createFleet(30);
    const model = buildAgentGraphModel({
      ...fleet,
      density: "auto",
    });

    expect(model.counts.agents).toBe(30);
    expect(model.resolvedDensity).toBe("compact");
    expect(model.nodes).toHaveLength(35); // 30 agents + 5 tools
    expect(model.counts.needsYou).toBe(2);
    expect(model.counts.failed).toBe(1);
    expect(model.attentionAgents.map((a) => a.id)).toEqual(["lead-2", "agent-7", "agent-3"]);

    // Verify no two placed node boxes overlap.
    const boxes = model.nodes.map((n) => ({
      id: n.id,
      x: n.x ?? 0,
      y: n.y ?? 0,
      w: n.width ?? 172,
      h: 46,
    }));
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        expect(overlaps, `nodes ${String(a.id)} and ${String(b.id)} must not overlap`).toBe(false);
      }
    }
  });

  it("filters to attention-only and active calls cleanly", () => {
    const fleet = createFleet(10);
    const attention = buildAgentGraphModel({ ...fleet, filter: "attention" });
    expect(attention.agentRows.every((r) => r.attention)).toBe(true);
    expect(attention.agentRows.length).toBeGreaterThan(0);

    const active = buildAgentGraphModel({ ...fleet, filter: "active" });
    expect(active.agentRows.map((r) => r.id)).toEqual(["lead-1"]);
    expect(active.toolRows.map((t) => t.id)).toEqual(["t-git", "t-ci"]);
  });
});

describe("J3AgentGraph component", () => {
  it("mounts J3Graph, flags Needs you and Failed immediately, and switches to Table fallback", async () => {
    const wrapper = mount(J3AgentGraph, {
      global: { plugins: [UI] },
      props: {
        agents: [
          { id: "lead", name: "Lead", role: "Lead", model: "opus-5-5", state: "working", updatedAt: "16:10" },
          { id: "coord", name: "Coordinator", state: "needs-you", parentId: "lead", attentionReason: "Approve merge" },
          { id: "scout", name: "Scout", state: "failed", parentId: "lead", attentionReason: "Timeout" },
          { id: "unrec", name: "Partial" },
        ],
        tools: [
          { id: "git", name: "Git CLI", kind: "cli", state: "ok" },
          { id: "webhook", name: "Webhook" },
        ],
        calls: [
          { id: "c1", agentId: "lead", toolId: "git", direction: "call", state: "calling", durationMs: 25 },
          { id: "c2", agentId: "unrec", toolId: "webhook" },
        ],
      },
    });

    expect(wrapper.findComponent(J3Graph).exists()).toBe(true);
    const flags = wrapper.findAll("button.j3-agent-graph-flag");
    expect(flags).toHaveLength(2);
    expect(flags[0].text()).toContain("Coordinator");
    expect(flags[0].text()).toContain("Approve merge");
    expect(flags[1].text()).toContain("Scout");

    // Click flag button selects agent and shows details.
    await flags[0].trigger("click");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["coord"]);
    expect(wrapper.find(".j3-agent-graph-detail").text()).toContain("Coordinator");
    expect(wrapper.find(".j3-agent-graph-detail").text()).toContain("Not recorded");

    // Switch to Table fallback.
    const tableTab = wrapper.findAll("button").find((b) => b.text().trim() === "Table");
    expect(tableTab).toBeTruthy();
    await tableTab!.trigger("click");
    expect(wrapper.attributes("data-j3-view")).toBe("list");
    expect(wrapper.find("table.j3-agent-graph-table").exists()).toBe(true);
    expect(wrapper.text()).toContain("Not recorded");
    expect(wrapper.text()).toContain("Webhook");
  });

  it("renders a clear empty state when no agents or tools are recorded", () => {
    const wrapper = mount(J3AgentGraph, {
      global: { plugins: [UI] },
      props: { agents: [], tools: [], calls: [] },
    });
    expect(wrapper.find(".j3-agent-graph-empty").text()).toContain("No agents or tools recorded.");
  });
});
