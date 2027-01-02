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
  callPulseOptions,
  callPulseSignalColor,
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
    { id: "director", name: "Director", role: "Director", model: "Planner", state: "working", updatedAt: "16:20" },
  ];
  const leadCount = Math.min(5, Math.max(1, count - 1));
  for (let i = 0; i < leadCount; i += 1) {
    agents.push({
      id: `lead-${i + 1}`,
      name: `Lead ${i + 1}`,
      role: "Lead",
      model: "Planner",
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
      model: idx % 3 === 0 ? undefined : "Fast",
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
    expect(formatRecordedValue("Planner")).toBe("Planner");
    expect(formatRecordedDuration(undefined)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(Number.NaN)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(-5)).toBe(NOT_RECORDED_LABEL);
    expect(formatRecordedDuration(42.6)).toBe("43 ms");

    const model = buildAgentGraphModel({
      agents: [{ id: "bare-agent", summary: "   ", role: "  " }],
      tools: [{ id: "bare-tool", kind: "   " }],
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
    expect(model.nodes[0].meta).toBe("Not recorded");
    expect(model.nodes[1].meta).toBe("Not recorded");
  });

  it("reuses #1163 shared curved trunks, honors caller groups (a2.3), and uses non-redirected pulse/edge roles (a2.5)", () => {
    const model = buildAgentGraphModel({
      agents: [
        { id: "dir", name: "Director", state: "working" },
        { id: "l1", name: "Lead 1", state: "working", parentId: "dir", group: "core" },
        { id: "l2", name: "Lead 2", state: "needs-you", parentId: "dir", group: "core" },
        { id: "l3", name: "Lead 3", state: "failed", parentId: "dir" },
      ],
      tools: [
        { id: "br", name: "Browser", kind: "browser", state: "failed" },
        { id: "git", name: "Git", kind: "cli", state: "ok" },
        { id: "ci", name: "CI", kind: "api", state: "working" },
      ],
      calls: [
        { id: "call-1", agentId: "l1", toolId: "git", direction: "call", state: "calling" },
        { id: "call-2", agentId: "l1", toolId: "ci", direction: "answer", state: "answering" },
        { id: "call-3", agentId: "l3", toolId: "br", direction: "call", state: "failed" },
      ],
      groups: [{ id: "core", label: "Core team" }],
    });

    // a2.3: caller-supplied team group emitted alongside Tools group (without hardcoded height).
    expect(model.groups.map((g) => g.id)).toEqual(["core", "__j3_agent_graph_tools__"]);
    expect(model.groups[0].nodes).toEqual(["l1", "l2"]);
    expect(model.groups[1].height).toBeUndefined();

    // Barycenter ordering puts l1's tools (git, ci) left of l3's tool (br).
    const toolOrder = model.nodes.filter((n) => n.group === "__j3_agent_graph_tools__").map((n) => n.id);
    expect(toolOrder.indexOf("br")).toBeGreaterThan(toolOrder.indexOf("git"));

    // a2.5: never emits banned-hue warn or info roles into J3Graph links or pulse options.
    for (const link of model.links) {
      expect(link.color).not.toBe("warn");
      expect(link.color).not.toBe("info");
      expect(link.signalColor).not.toBe("warn");
      expect(link.signalColor).not.toBe("info");
    }
    expect(callPulseOptions("needs-you", "call")).toEqual({ kind: "question", loop: false });
    expect(callPulseOptions("failed", "call")).toEqual({ kind: "failed", loop: false });
    expect(callPulseOptions("answering", "answer")).toEqual({ color: "ok", loop: false });
    expect(callPulseOptions("calling", "call")).toEqual({ color: "accent", loop: false });
    expect(callPulseSignalColor("calling", "call")).toBe("accent");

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
    const model = buildAgentGraphModel({ ...fleet, density: "auto" });

    expect(model.counts.agents).toBe(30);
    expect(model.resolvedDensity).toBe("compact");
    expect(model.nodes).toHaveLength(35);
    expect(model.counts.needsYou).toBe(2);
    expect(model.counts.failed).toBe(1);
    expect(model.attentionAgents.map((a) => a.id)).toEqual(["lead-2", "agent-7", "agent-3"]);

    const boxes = model.nodes.map((n) => ({ id: n.id, x: n.x ?? 0, y: n.y ?? 0, w: n.width ?? 172, h: 46 }));
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        const overlaps = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        expect(overlaps, `nodes ${String(a.id)} and ${String(b.id)} must not overlap`).toBe(false);
      }
    }
  });
});

describe("J3AgentGraph component", () => {
  it("preserves uncontrolled view/filter when modelValue updates (a2.1), emits select once (a2.2), and focuses table row button in list view (a2.4)", async () => {
    const wrapper = mount(J3AgentGraph, {
      attachTo: document.body,
      global: { plugins: [UI] },
      props: {
        modelValue: "lead",
        agents: [
          { id: "lead", name: "Lead", role: "Lead", model: "Planner", state: "working", updatedAt: "16:10" },
          { id: "coord", name: "Coordinator", state: "needs-you", parentId: "lead", attentionReason: "Approve merge" },
          { id: "scout", name: "Scout", state: "failed", parentId: "lead", attentionReason: "Timeout" },
        ],
        tools: [{ id: "git", name: "Git CLI", kind: "cli", state: "ok" }],
        calls: [{ id: "c1", agentId: "lead", toolId: "git", direction: "call", state: "calling", durationMs: 25 }],
      },
    });

    // a2.2: clicking a node inside J3Graph emits select & update:modelValue once.
    const graph = wrapper.findComponent(J3Graph);
    expect(graph.exists()).toBe(true);
    expect(graph.props("phoneList")).toBe(true);
    graph.vm.$emit("update:modelValue", "coord");
    graph.vm.$emit("select", { id: "coord", label: "Coordinator" });
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("select")).toHaveLength(1);
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);

    // a2.1: switching to Table view and then updating modelValue prop keeps view="list".
    const tableRadio = wrapper.findAll('button[role="radio"]').find((b) => b.text().trim() === "Table");
    await tableRadio!.trigger("click");
    expect(wrapper.attributes("data-j3-view")).toBe("list");
    await wrapper.setProps({ modelValue: "scout" });
    expect(wrapper.attributes("data-j3-view")).toBe("list");

    // a2.4: focusNode in Table view moves focus to the matching row button.
    const vm = wrapper.vm as unknown as { focusNode: (id: string) => boolean };
    expect(vm.focusNode("coord")).toBe(true);
    await wrapper.vm.$nextTick();
    expect((document.activeElement as HTMLElement | null)?.dataset.nodeId).toBe("coord");

    wrapper.unmount();
  });

  it("renders a clear empty state when no agents or tools are recorded", () => {
    const wrapper = mount(J3AgentGraph, {
      global: { plugins: [UI] },
      props: { agents: [], tools: [], calls: [] },
    });
    expect(wrapper.find(".j3-agent-graph-empty").text()).toContain("No agents or tools recorded.");
  });
});
