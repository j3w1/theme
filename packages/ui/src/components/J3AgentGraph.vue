<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useSelectable } from "../config";
import type {
  J3AgentGraphEvents,
  J3AgentGraphFilter,
  J3AgentGraphMethods,
  J3AgentGraphProps,
  J3AgentGraphPulseOptions,
  J3AgentGraphView,
} from "../metadata/agent-graph";
import type { J3GraphMethods, J3GraphNode } from "../metadata/graph";
import {
  buildAgentGraphModel,
  callPulseOptions,
  NOT_RECORDED_LABEL,
} from "../primitives/agent-graph";
import J3Button from "./J3Button.vue";
import J3Graph from "./J3Graph.vue";
import J3Icon from "./J3Icon.vue";
import J3Segmented from "./J3Segmented.vue";
import J3Status, { type J3StatusState } from "./J3Status.vue";

export type {
  J3AgentGraphAgent,
  J3AgentGraphCall,
  J3AgentGraphCallDirection,
  J3AgentGraphCallState,
  J3AgentGraphDensity,
  J3AgentGraphEvents,
  J3AgentGraphFilter,
  J3AgentGraphGroup,
  J3AgentGraphMethods,
  J3AgentGraphProps,
  J3AgentGraphPulseOptions,
  J3AgentGraphSelection,
  J3AgentGraphState,
  J3AgentGraphTool,
  J3AgentGraphView,
} from "../metadata/agent-graph";

const props = withDefaults(defineProps<J3AgentGraphProps>(), {
  view: "graph",
  filter: "all",
  height: 480,
  label: "Live agent graph",
  density: "auto",
  notRecordedLabel: "Not recorded",
  controls: true,
  selectable: undefined,
});
const emit = defineEmits<J3AgentGraphEvents>();

const selectable = useSelectable("content", () => props.selectable);
const rootRef = ref<HTMLElement | null>(null);
const graphRef = ref<J3GraphMethods | null>(null);
const sel = ref(props.modelValue);
const view = ref<J3AgentGraphView>(props.view);
const filter = ref<J3AgentGraphFilter>(props.filter);

watch(() => props.modelValue, (v) => { sel.value = v; });
watch(() => props.view, (v) => { view.value = v; });
watch(() => props.filter, (v) => { filter.value = v; });

const selectedId = computed(() => (props.modelValue !== undefined ? props.modelValue : sel.value));
const nr = computed(() => props.notRecordedLabel?.trim() || NOT_RECORDED_LABEL);
const model = computed(() =>
  buildAgentGraphModel({
    agents: props.agents,
    tools: props.tools,
    calls: props.calls,
    groups: props.groups,
    filter: filter.value,
    selectedId: selectedId.value,
    density: props.density,
    notRecordedLabel: nr.value,
  }),
);

const selectedAgent = computed(() => model.value.agentRows.find((r) => r.id === selectedId.value) ?? null);
const selectedTool = computed(() => model.value.toolRows.find((r) => r.id === selectedId.value) ?? null);

// Show recorded fields and a single Not recorded notice when core telemetry is missing; omit empty optionals.
const detailPairs = computed<[string, string | number][]>(() => {
  const missing = nr.value;
  if (selectedAgent.value) {
    const a = selectedAgent.value;
    const pairs: [string, string | number][] = [];
    if (a.role !== missing) pairs.push(["Role", a.role]);
    if (a.model !== missing) pairs.push(["Model", a.model]);
    if (a.parentName !== missing) pairs.push(["Leads from", a.parentName]);
    if (a.updatedAt !== missing) pairs.push(["Updated", a.updatedAt]);
    if (a.attentionReason !== missing) pairs.push(["Attention", a.attentionReason]);
    if (a.calls.length) pairs.push(["Calls", a.calls.length]);
    if (!pairs.length || (!a.stateRecorded && a.model === missing)) pairs.push(["Details", missing]);
    return pairs;
  }
  if (selectedTool.value) {
    const t = selectedTool.value;
    const pairs: [string, string | number][] = [];
    if (t.kind !== missing) pairs.push(["Kind", t.kind]);
    if (t.endpoint !== missing) pairs.push(["Endpoint", t.endpoint]);
    if (t.callCount) pairs.push(["Calls", t.callCount]);
    if (t.summary !== missing) pairs.push(["Summary", t.summary]);
    if (!pairs.length) pairs.push(["Details", missing]);
    return pairs;
  }
  return [];
});

const filterItems = computed(() => [
  { value: "all", label: `All (${model.value.counts.agents})` },
  { value: "attention", label: `Attention (${model.value.counts.needsYou + model.value.counts.failed})` },
  { value: "active", label: `Live (${model.value.counts.activeCalls})` },
]);
const viewItems = [
  { value: "graph", label: "Graph" },
  { value: "list", label: "Table" },
] as const;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const setView = (next: string | number | undefined) => {
  const v: J3AgentGraphView = next === "list" ? "list" : "graph";
  view.value = v;
  emit("update:view", v);
};

const setFilter = (next: string | number | undefined) => {
  const v: J3AgentGraphFilter = next === "attention" || next === "active" ? next : "all";
  filter.value = v;
  emit("update:filter", v);
};

function selectById(id?: string): void {
  sel.value = id;
  emit("update:modelValue", id);
  if (!id) return;
  const kind = model.value.nodeKindById.get(id) ?? (props.tools?.some((t) => t.id === id) ? "tool" : "agent");
  emit("select", kind === "tool" ? { kind, id, tool: props.tools?.find((t) => t.id === id) } : { kind, id, agent: props.agents?.find((a) => a.id === id) });
}

function focusNode(id: string): boolean {
  const index = model.value.nodes.findIndex((n) => String(n.id) === id);
  if (index < 0) return false;
  selectById(id);
  if (view.value === "graph") {
    graphRef.value?.focus(index);
  } else {
    void nextTick(() => {
      const buttons = rootRef.value?.querySelectorAll<HTMLButtonElement>("button.j3-agent-graph-row-btn");
      buttons?.forEach((btn) => { if (btn.dataset.nodeId === id) btn.focus(); });
    });
  }
  return true;
}

const jumpToAttention = (id: string) => {
  if (!model.value.nodeKindById.has(id) && filter.value !== "all") setFilter("all");
  void nextTick(() => focusNode(id));
};

const showSelectedInGraph = () => {
  const id = selectedId.value;
  setView("graph");
  if (id) void nextTick(() => focusNode(id));
};

function pulseCall(callId: string, options?: J3AgentGraphPulseOptions): boolean {
  if (!graphRef.value) return false;
  const linkId = model.value.callLinkIdByCallId.get(callId) ?? callId;
  return graphRef.value.pulse(linkId, callPulseOptions(options?.state, options?.direction, Boolean(options?.loop)));
}

const ROLE_ICONS: Record<string, string> = {
  director: "director", lead: "lead", orchestrator: "orchestrator", coordinator: "orchestrator",
  worker: "code", builder: "code", reviewer: "reviewer", scout: "scout", analyst: "analyst", challenger: "challenger", designer: "edit",
};
const nodeIcon = (node: J3GraphNode) => {
  if (model.value.nodeKindById.get(String(node.id ?? "")) === "tool") return "terminal";
  const key = (node.role ?? "").toLowerCase();
  return Object.hasOwn(ROLE_ICONS, key) ? ROLE_ICONS[key] : "orchestrator";
};

defineExpose<J3AgentGraphMethods>({ fit: () => graphRef.value?.fit(), focusNode, pulseCall });
</script>

<template>
  <section
    ref="rootRef"
    class="j3-agent-graph"
    data-j3-cmp="J3AgentGraph"
    :data-j3-selectable="String(selectable)"
    v-bind="{ 'data-j3-view': view, 'data-j3-density': model.resolvedDensity }"
    :aria-label="label"
  >
    <header class="j3-agent-graph-bar">
      <div class="j3-agent-graph-summary">
        <span class="j3-agent-graph-count">{{ plural(model.counts.agents, "agent") }} · {{ plural(model.counts.tools, "tool") }}</span>
        <J3Status v-if="model.counts.needsYou" state="needs-you" :count="model.counts.needsYou" :selectable="selectable" />
        <J3Status v-if="model.counts.failed" state="failed" :count="model.counts.failed" :selectable="selectable" />
        <J3Status v-if="model.counts.working" state="working" :count="model.counts.working" :selectable="selectable" />
      </div>
      <div class="j3-agent-graph-controls">
        <J3Segmented label="Filter agents" :items="filterItems" :model-value="filter" :selectable="selectable" @update:model-value="setFilter" />
        <J3Segmented label="View mode" :items="viewItems" :model-value="view" :selectable="selectable" @update:model-value="setView" />
      </div>
    </header>

    <div v-if="model.attentionAgents.length" class="j3-agent-graph-attention" role="group" :aria-label="`${label} flagged agents`">
      <span class="j3-agent-graph-attention-label">Flagged now</span>
      <div class="j3-agent-graph-attention-list">
        <button
          v-for="item in model.attentionAgents"
          :key="item.id"
          type="button"
          class="j3-agent-graph-flag"
          :class="{ 'j3-agent-graph-flag--selected': selectedId === item.id }"
          :aria-pressed="selectedId === item.id"
          @click="jumpToAttention(item.id)"
        >
          <span class="j3-agent-graph-flag-head">
            <J3Status :state="item.state as J3StatusState" size="sm" :selectable="selectable" />
            <span class="j3-agent-graph-flag-name">{{ item.name }}</span>
          </span>
          <span v-if="item.attentionReason !== nr" class="j3-agent-graph-flag-reason">{{ item.attentionReason }}</span>
        </button>
      </div>
    </div>

    <div v-if="!model.nodes.length" class="j3-agent-graph-empty" role="status">
      <p>{{ !model.counts.agents && !model.counts.tools ? "No agents or tools recorded." : "No agents or tools match the current filter." }}</p>
      <J3Button v-if="model.counts.agents || model.counts.tools" :selectable="selectable" @click="setFilter('all')">Show all</J3Button>
    </div>

    <div v-else-if="view === 'graph'" class="j3-agent-graph-canvas">
      <J3Graph
        ref="graphRef"
        :nodes="model.nodes"
        :links="model.links"
        :groups="model.groups"
        :legend="model.legend"
        :highlight="model.highlight.length ? model.highlight : undefined"
        :model-value="selectedId"
        :height="height"
        :label="label"
        :density="model.resolvedDensity"
        layout="fixed"
        :phone-list="true"
        :controls="controls"
        :selectable="selectable"
        @select="(n) => n.id != null && selectById(String(n.id))"
      >
        <template #glyph="{ node }">
          <J3Icon :name="nodeIcon(node)" :size="model.resolvedDensity === 'compact' ? 10 : 14" :selectable="selectable" />
        </template>
      </J3Graph>
    </div>

    <div v-else class="j3-agent-graph-tables" role="group" :aria-label="`${label} table`">
      <div class="j3-agent-graph-table-wrap" tabindex="0">
        <table class="j3-agent-graph-table">
          <caption>Agents and tool calls</caption>
          <thead>
            <tr><th scope="col">Agent</th><th scope="col">Role</th><th scope="col">State</th><th scope="col">Model</th><th scope="col">Tool calls</th><th scope="col">Updated</th><th scope="col">Attention</th></tr>
          </thead>
          <tbody>
            <tr v-for="row in model.agentRows" :key="row.id" :class="{ 'j3-agent-graph-row--selected': selectedId === row.id }">
              <td><button type="button" class="j3-agent-graph-row-btn" v-bind="{ 'data-node-id': row.id }" :aria-pressed="selectedId === row.id" @click="selectById(row.id)">{{ row.name }}</button></td>
              <td>{{ row.role === nr ? "" : row.role }}</td>
              <td>
                <J3Status v-if="row.stateRecorded" :state="row.state as J3StatusState" size="sm" :selectable="selectable" />
                <span v-else class="j3-agent-graph-unrecorded">{{ nr }}</span>
              </td>
              <td>{{ row.model === nr ? "" : row.model }}</td>
              <td>
                <ul v-if="row.calls.length" class="j3-agent-graph-call-list">
                  <li v-for="c in row.calls" :key="c.id">
                    {{ c.toolName }}<span v-if="c.direction !== nr || c.stateRecorded || c.duration !== nr" class="j3-agent-graph-call-meta">({{ [c.direction !== nr ? c.direction : "", c.stateRecorded ? c.state : "", c.duration !== nr ? c.duration : ""].filter(Boolean).join(" · ") }})</span>
                  </li>
                </ul>
              </td>
              <td>{{ row.updatedAt === nr ? "" : row.updatedAt }}</td>
              <td>{{ row.attentionReason === nr ? "" : row.attentionReason }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="model.toolRows.length" class="j3-agent-graph-table-wrap" tabindex="0">
        <table class="j3-agent-graph-table">
          <caption>Tools</caption>
          <thead>
            <tr><th scope="col">Tool</th><th scope="col">Kind</th><th scope="col">State</th><th scope="col" class="j3-agent-graph-num">Calls</th><th scope="col">Endpoint</th></tr>
          </thead>
          <tbody>
            <tr v-for="tool in model.toolRows" :key="tool.id" :class="{ 'j3-agent-graph-row--selected': selectedId === tool.id }">
              <td><button type="button" class="j3-agent-graph-row-btn" v-bind="{ 'data-node-id': tool.id }" :aria-pressed="selectedId === tool.id" @click="selectById(tool.id)">{{ tool.name }}</button></td>
              <td>{{ tool.kind === nr ? "" : tool.kind }}</td>
              <td>
                <J3Status v-if="tool.stateRecorded" :state="tool.state as J3StatusState" size="sm" :selectable="selectable" />
                <span v-else class="j3-agent-graph-unrecorded">{{ nr }}</span>
              </td>
              <td class="j3-agent-graph-num">{{ tool.callCount }}</td>
              <td>{{ tool.endpoint === nr ? "" : tool.endpoint }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="selectedAgent || selectedTool" class="j3-agent-graph-detail" aria-live="polite">
      <div class="j3-agent-graph-detail-head">
        <div class="j3-agent-graph-detail-title">
          <strong>{{ selectedAgent ? selectedAgent.name : selectedTool!.name }}</strong>
          <J3Status v-if="selectedAgent ? selectedAgent.stateRecorded : selectedTool!.stateRecorded" :state="(selectedAgent ? selectedAgent.state : selectedTool!.state) as J3StatusState" size="sm" :selectable="selectable" />
          <span v-else class="j3-agent-graph-unrecorded">{{ nr }}</span>
        </div>
        <div class="j3-agent-graph-detail-actions">
          <J3Button v-if="view === 'list'" :selectable="selectable" @click="showSelectedInGraph">Show in graph</J3Button>
          <J3Button :selectable="selectable" @click="selectById(undefined)">Clear</J3Button>
        </div>
      </div>
      <dl class="j3-agent-graph-dl">
        <div v-for="[k, v] in detailPairs" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div>
      </dl>
    </div>
  </section>
</template>
