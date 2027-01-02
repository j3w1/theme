import type { J3Selectable } from "../config";
import type { ComponentMetadata } from "./component";
import type { J3GraphColorRole, J3GraphControls, J3GraphDensity } from "./graph";

export type J3AgentGraphState =
  | "working"
  | "needs-you"
  | "failed"
  | "error"
  | "waiting"
  | "blocked"
  | "review"
  | "queued"
  | "idle"
  | "ok"
  | "success"
  | "unknown";

export type J3AgentGraphCallState = "calling" | "answering" | "ok" | "failed" | "needs-you" | "idle";
export type J3AgentGraphCallDirection = "call" | "answer";
export type J3AgentGraphView = "graph" | "list";
export type J3AgentGraphFilter = "all" | "attention" | "active";
export type J3AgentGraphDensity = J3GraphDensity | "auto";

export interface J3AgentGraphAgent {
  readonly id: string;
  readonly name?: string;
  readonly label?: string;
  readonly role?: string;
  readonly state?: J3AgentGraphState;
  readonly parentId?: string | null;
  readonly group?: string;
  readonly model?: string;
  readonly updatedAt?: string;
  readonly summary?: string;
  readonly attentionReason?: string;
  readonly color?: J3GraphColorRole | (string & {});
}

export interface J3AgentGraphTool {
  readonly id: string;
  readonly name?: string;
  readonly label?: string;
  readonly kind?: string;
  readonly state?: J3AgentGraphState;
  readonly endpoint?: string;
  readonly summary?: string;
  readonly color?: J3GraphColorRole | (string & {});
}

export interface J3AgentGraphCall {
  readonly id?: string;
  readonly agentId: string;
  readonly toolId: string;
  readonly label?: string;
  readonly direction?: J3AgentGraphCallDirection;
  readonly state?: J3AgentGraphCallState;
  readonly durationMs?: number;
  readonly timestamp?: string;
  readonly pulse?: boolean;
}

export interface J3AgentGraphGroup {
  readonly id: string;
  readonly label: string;
  readonly color?: J3GraphColorRole | (string & {});
}

export interface J3AgentGraphSelection {
  readonly kind: "agent" | "tool";
  readonly id: string;
  readonly agent?: J3AgentGraphAgent;
  readonly tool?: J3AgentGraphTool;
}

export interface J3AgentGraphPulseOptions {
  readonly direction?: J3AgentGraphCallDirection;
  readonly state?: J3AgentGraphCallState;
  readonly loop?: boolean;
}

export interface J3AgentGraphProps {
  /** Agents shown in the graph and table fallback. */
  agents?: readonly J3AgentGraphAgent[];
  /** Tools called by agents, grouped in the Tools tier. */
  tools?: readonly J3AgentGraphTool[];
  /** Directed tool calls linking agents to tools, with optional live call/answer pulses. */
  calls?: readonly J3AgentGraphCall[];
  /** Optional team or workspace groups for agents. */
  groups?: readonly J3AgentGraphGroup[];
  /** Currently selected agent or tool id (v-model). */
  modelValue?: string;
  /** Active presentation: interactive graph or accessible table/list fallback (v-model:view). */
  view?: J3AgentGraphView;
  /** Filter for all nodes, attention-only (Needs you and Failed), or active calls (v-model:filter). */
  filter?: J3AgentGraphFilter;
  /** Graph viewport height in pixels (default 480). */
  height?: number;
  /** Accessible name of the live agent graph region (default "Live agent graph"). */
  label?: string;
  /** Card density: "auto" switches to compact from 12 agents so 30+ agents stay readable. */
  density?: J3AgentGraphDensity;
  /** Label shown whenever a field is not recorded (default "Not recorded"). */
  notRecordedLabel?: string;
  /** Pan and zoom controls passed through to J3Graph. */
  controls?: J3GraphControls;
  selectable?: J3Selectable;
}

export interface J3AgentGraphEvents {
  "update:modelValue": [value: string | undefined];
  "update:view": [value: J3AgentGraphView];
  "update:filter": [value: J3AgentGraphFilter];
  select: [selection: J3AgentGraphSelection];
}

export interface J3AgentGraphMethods {
  fit(): void;
  focusNode(id: string): boolean;
  pulseCall(callId: string, options?: J3AgentGraphPulseOptions): boolean;
}

export const agentGraphDefaults = {
  view: "graph" as J3AgentGraphView,
  filter: "all" as J3AgentGraphFilter,
  height: 480,
  label: "Live agent graph",
  density: "auto" as J3AgentGraphDensity,
  notRecordedLabel: "Not recorded",
  controls: true as J3GraphControls,
  selectable: undefined,
} as const satisfies Partial<J3AgentGraphProps>;

export const AGENT_GRAPH_RUNTIME_TOKENS = [
  "--color-v5-accent",
  "--color-v5-bright",
  "--color-v5-canvas",
  "--color-v5-danger",
  "--color-v5-divider",
  "--color-v5-edge",
  "--color-v5-focus",
  "--color-v5-gold",
  "--color-v5-green",
  "--color-v5-hover",
  "--color-v5-line",
  "--color-v5-muted",
  "--color-v5-rose",
  "--color-v5-selected",
  "--color-v5-status-attention",
  "--color-v5-status-danger",
  "--color-v5-status-info",
  "--color-v5-status-ok",
  "--color-v5-structure",
  "--color-v5-subtle",
  "--color-v5-text",
  "--v5-size-gap",
  "--v5-size-hair",
  "--v5-size-space-2",
  "--v5-size-space-4",
  "--v5-size-space-6",
  "--v5-size-space-8",
  "--v5-size-space-12",
  "--v5-type-font-caption",
  "--v5-type-font-ui",
  "--v5-type-leading-ui",
  "--v5-type-mono",
] as const;

export const agentGraphMetadata = {
  props: {
    agents: { required: false, type: "readonly J3AgentGraphAgent[]" },
    tools: { required: false, type: "readonly J3AgentGraphTool[]" },
    calls: { required: false, type: "readonly J3AgentGraphCall[]" },
    groups: { required: false, type: "readonly J3AgentGraphGroup[]" },
    modelValue: { required: false, type: "string" },
    view: { required: false, type: '"graph" | "list"', default: agentGraphDefaults.view },
    filter: { required: false, type: '"all" | "attention" | "active"', default: agentGraphDefaults.filter },
    height: { required: false, type: "number", default: agentGraphDefaults.height },
    label: { required: false, type: "string", default: agentGraphDefaults.label },
    density: { required: false, type: '"auto" | "default" | "compact"', default: agentGraphDefaults.density },
    notRecordedLabel: { required: false, type: "string", default: agentGraphDefaults.notRecordedLabel },
    controls: { required: false, type: 'boolean | "external"', default: agentGraphDefaults.controls },
    selectable: { required: false, type: 'boolean | "all"' },
  },
  slots: {},
  events: {
    "update:modelValue": { payload: ["value: string | undefined"] },
    "update:view": { payload: ["value: J3AgentGraphView"] },
    "update:filter": { payload: ["value: J3AgentGraphFilter"] },
    select: { payload: ["selection: J3AgentGraphSelection"] },
  },
  methods: {
    fit: { parameters: [], returns: "void" },
    focusNode: { parameters: ["id: string"], returns: "boolean" },
    pulseCall: { parameters: ["callId: string", "options?: J3AgentGraphPulseOptions"], returns: "boolean" },
  },
} satisfies ComponentMetadata<J3AgentGraphProps, Record<never, never>, J3AgentGraphEvents, J3AgentGraphMethods>;
