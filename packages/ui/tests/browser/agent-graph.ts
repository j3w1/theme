import { createApp, h, reactive, ref } from "vue";
import UI, {
  J3AgentGraph,
  J3Button,
  J3Provider,
  type J3AgentGraphAgent,
  type J3AgentGraphCall,
  type J3AgentGraphMethods,
  type J3AgentGraphTool,
} from "../../src/index";

const mainAgents: J3AgentGraphAgent[] = [
  { id: "director", name: "Director", role: "Director", model: "opus-5-5", state: "working", updatedAt: "16:18" },
  { id: "lead", name: "Theme lead", role: "Lead", model: "opus-5-5", state: "working", parentId: "director", updatedAt: "16:17" },
  { id: "coord", name: "#1184 Graph", role: "Coordinator", model: "gemini-4-neon", state: "needs-you", parentId: "director", updatedAt: "16:16", attentionReason: "Approve visual review" },
  { id: "scout", name: "Browser scout", role: "Scout", state: "failed", parentId: "director", attentionReason: "Timeout on 412 px" },
];

const mainTools: J3AgentGraphTool[] = [
  { id: "git", name: "Git CLI", kind: "cli", state: "ok", endpoint: "local" },
  { id: "github", name: "GitHub API", kind: "api", state: "working", endpoint: "api.github.com" },
  { id: "browser", name: "Chromium", kind: "browser", state: "failed", endpoint: "ci-runner" },
];

const mainCalls: J3AgentGraphCall[] = [
  { id: "c-lead-git", agentId: "lead", toolId: "git", label: "diff", direction: "call", state: "calling", durationMs: 42, timestamp: "16:17" },
  { id: "c-lead-gh", agentId: "lead", toolId: "github", label: "checks", direction: "answer", state: "answering", durationMs: 185, timestamp: "16:18" },
  { id: "c-coord-gh", agentId: "coord", toolId: "github", label: "card", direction: "call", state: "needs-you", timestamp: "16:16" },
  { id: "c-scout-br", agentId: "scout", toolId: "browser", label: "capture", direction: "call", state: "failed", durationMs: 30000 },
];

const fleetTools: J3AgentGraphTool[] = [
  { id: "ft-git", name: "Git CLI", kind: "cli", state: "ok" },
  { id: "ft-ci", name: "GitHub CI", kind: "api", state: "working" },
  { id: "ft-br", name: "Playwright", kind: "browser", state: "failed" },
  { id: "ft-rg", name: "Code search", kind: "index", state: "ok" },
  { id: "ft-mail", name: "Orca mail", kind: "ipc", state: "ok" },
  { id: "ft-docs", name: "Docs gen", kind: "cli", state: "ok" },
];

const fleetAgents: J3AgentGraphAgent[] = [
  { id: "f-dir", name: "Director", role: "Director", model: "opus-5-5", state: "working", updatedAt: "16:20" },
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `f-lead-${i + 1}`,
    name: `Lead ${i + 1}`,
    role: "Lead",
    model: "opus-5-5",
    state: (i === 1 ? "needs-you" : "working") as J3AgentGraphAgent["state"],
    parentId: "f-dir",
    updatedAt: "16:19",
    attentionReason: i === 1 ? "Waiting on release" : undefined,
  })),
  ...Array.from({ length: 24 }, (_, i) => ({
    id: `f-w-${i + 1}`,
    name: `Agent ${i + 1}`,
    role: i % 2 === 0 ? "Scout" : "Builder",
    model: i % 3 === 0 ? undefined : "gemini-4-neon",
    state: (i === 4 ? "failed" : i === 11 ? "needs-you" : i % 4 === 0 ? "working" : "idle") as J3AgentGraphAgent["state"],
    parentId: `f-lead-${(i % 5) + 1}`,
    updatedAt: i % 4 === 0 ? undefined : "16:18",
    attentionReason: i === 4 ? "Capture failed" : i === 11 ? "Needs decision" : undefined,
  })),
];

const fleetCalls: J3AgentGraphCall[] = [
  { id: "fc-1", agentId: "f-w-1", toolId: "ft-git", label: "status", direction: "call", state: "calling", durationMs: 28 },
  { id: "fc-2", agentId: "f-w-2", toolId: "ft-ci", label: "runs", direction: "answer", state: "answering", durationMs: 210 },
  { id: "fc-3", agentId: "f-w-5", toolId: "ft-br", label: "shot", direction: "call", state: "failed", durationMs: 15200 },
  { id: "fc-4", agentId: "f-w-12", toolId: "ft-mail", label: "card", direction: "call", state: "needs-you" },
];

const partialAgents: J3AgentGraphAgent[] = [
  { id: "p-1", name: "Unrecorded agent" },
  { id: "p-2", name: "Needs review", state: "needs-you", attentionReason: "Check output" },
];
const partialTools: J3AgentGraphTool[] = [{ id: "pt-1", name: "Custom hook" }];
const partialCalls: J3AgentGraphCall[] = [{ id: "pc-1", agentId: "p-1", toolId: "pt-1" }];

const state = reactive({
  mainSelected: "lead" as string | undefined,
  mainView: "graph" as "graph" | "list",
  pulseResult: "",
  reducedPulseResult: "",
});

const mainRef = ref<J3AgentGraphMethods | null>(null);
const reducedRef = ref<J3AgentGraphMethods | null>(null);

const host = document.body.appendChild(document.createElement("section"));
host.id = "agent-graph-fixture";
document.getElementById("app")?.setAttribute("hidden", "");

createApp(() =>
  h(J3Provider, null, () =>
    h("div", { style: "display: grid; gap: 24px; padding: 16px; max-width: 100%; min-width: 0;" }, [
      h("div", { id: "ag-main" }, [
        h(J3AgentGraph, {
          ref: mainRef,
          label: "Main agent graph",
          agents: mainAgents,
          tools: mainTools,
          calls: mainCalls,
          modelValue: state.mainSelected,
          view: state.mainView,
          height: 440,
          "onUpdate:modelValue": (v: string | undefined) => {
            state.mainSelected = v;
          },
          "onUpdate:view": (v: "graph" | "list") => {
            state.mainView = v;
          },
        }),
        h("div", { style: "display: flex; gap: 8px; margin-top: 8px;" }, [
          h(
            J3Button,
            {
              id: "ag-pulse-btn",
              size: "sm",
              onClick: () => {
                state.pulseResult = String(mainRef.value?.pulseCall("c-lead-git", { direction: "answer", state: "answering" }) ?? false);
              },
            },
            () => "Pulse answer",
          ),
          h("output", { id: "ag-pulse-out" }, state.pulseResult),
        ]),
      ]),
      h("div", { id: "ag-30" }, [
        h(J3AgentGraph, {
          label: "30-agent fleet",
          agents: fleetAgents,
          tools: fleetTools,
          calls: fleetCalls,
          height: 520,
        }),
      ]),
      h("div", { id: "ag-unrecorded" }, [
        h(J3AgentGraph, {
          label: "Unrecorded telemetry",
          agents: partialAgents,
          tools: partialTools,
          calls: partialCalls,
          view: "list",
          modelValue: "p-1",
        }),
      ]),
      h("div", { id: "ag-reduced", "data-j3-motion": "reduce" }, [
        h(J3AgentGraph, {
          ref: reducedRef,
          label: "Reduced motion agent graph",
          agents: mainAgents,
          tools: mainTools,
          calls: mainCalls,
          height: 360,
        }),
        h(
          J3Button,
          {
            id: "ag-reduced-pulse-btn",
            size: "sm",
            onClick: () => {
              state.reducedPulseResult = String(reducedRef.value?.pulseCall("c-lead-git", { direction: "call", state: "calling" }) ?? false);
            },
          },
          () => "Try reduced pulse",
        ),
        h("output", { id: "ag-reduced-pulse-out" }, state.reducedPulseResult),
      ]),
    ]),
  ),
)
  .use(UI)
  .mount(host);
