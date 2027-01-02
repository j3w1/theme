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
import type { J3GraphMethods, J3GraphNode, J3GraphNodeId } from "../metadata/graph";
import {
  buildAgentGraphModel,
  callLinkId,
  callPulseSignalColor,
  isActiveCallState,
  isAttentionAgentState,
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
const graphRef = ref<J3GraphMethods | null>(null);
const internalSelected = ref<string | undefined>(props.modelValue);
const internalView = ref<J3AgentGraphView>(props.view);
const internalFilter = ref<J3AgentGraphFilter>(props.filter);

watch(() => props.modelValue, (v) => { internalSelected.value = v; });
watch(() => props.view, (v) => { internalView.value = v; });
watch(() => props.filter, (v) => { internalFilter.value = v; });

const selectedId = computed(() => (props.modelValue !== undefined ? props.modelValue : internalSelected.value));
const notRecorded = computed(() => props.notRecordedLabel?.trim() || NOT_RECORDED_LABEL);

const model = computed(() =>
  buildAgentGraphModel({
    agents: props.agents,
    tools: props.tools,
    calls: props.calls,
    groups: props.groups,
    filter: internalFilter.value,
    selectedId: selectedId.value,
    density: props.density,
    notRecordedLabel: notRecorded.value,
  }),
);

const selectedAgent = computed(() => model.value.agentRows.find((r) => r.id === selectedId.value) ?? null);
const selectedTool = computed(() => model.value.toolRows.find((r) => r.id === selectedId.value) ?? null);
const detailPairs = computed<[string, string | number][]>(() => {
  if (selectedAgent.value) {
    const a = selectedAgent.value;
    return [
      ["Role", a.role],
      ["Model", a.model],
      ["Leads from", a.parentName],
      ["Updated", a.updatedAt],
      ["Attention", a.attentionReason],
      ["Calls", a.calls.length],
    ];
  }
  if (selectedTool.value) {
    const t = selectedTool.value;
    return [
      ["Kind", t.kind],
      ["Endpoint", t.endpoint],
      ["Recorded calls", t.callCount],
      ["Active calls", t.activeCount],
      ["Summary", t.summary],
    ];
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

function setView(next: string | number | undefined): void {
  const value: J3AgentGraphView = next === "list" ? "list" : "graph";
  internalView.value = value;
  emit("update:view", value);
}

function setFilter(next: string | number | undefined): void {
  const value: J3AgentGraphFilter = next === "attention" || next === "active" ? next : "all";
  internalFilter.value = value;
  emit("update:filter", value);
}

function selectById(id: string): void {
  const kind = model.value.nodeKindById.get(id) ?? (props.tools?.some((t) => t.id === id) ? "tool" : "agent");
  internalSelected.value = id;
  emit("update:modelValue", id);
  emit(
    "select",
    kind === "tool"
      ? { kind: "tool", id, tool: props.tools?.find((t) => t.id === id) }
      : { kind: "agent", id, agent: props.agents?.find((a) => a.id === id) },
  );
}

function clearSelection(): void {
  internalSelected.value = undefined;
  emit("update:modelValue", undefined);
}

function onGraphSelect(node: J3GraphNode): void {
  if (node.id != null) selectById(String(node.id));
}

function onGraphModelValue(value: J3GraphNodeId): void {
  const id = String(value);
  if (id !== selectedId.value) selectById(id);
}

function focusNode(id: string): boolean {
  const index = model.value.nodes.findIndex((n) => String(n.id) === id);
  if (index < 0) return false;
  selectById(id);
  if (internalView.value === "graph") graphRef.value?.focus(index);
  return true;
}

function jumpToAttention(id: string): void {
  if (!model.value.nodeKindById.has(id) && internalFilter.value !== "all") setFilter("all");
  void nextTick(() => focusNode(id));
}

function showSelectedInGraph(): void {
  const id = selectedId.value;
  setView("graph");
  if (id) void nextTick(() => focusNode(id));
}

function pulseCall(callId: string, options?: J3AgentGraphPulseOptions): boolean {
  if (!graphRef.value) return false;
  const linkId = model.value.callLinkIdByCallId.get(callId) ?? callId;
  return graphRef.value.pulse(linkId, {
    color: callPulseSignalColor(options?.state, options?.direction),
    loop: Boolean(options?.loop),
  });
}

const fit = () => graphRef.value?.fit();
const nodeIcon = (node: J3GraphNode) =>
  model.value.nodeKindById.get(String(node.id ?? "")) === "tool"
    ? "terminal"
    : isAttentionAgentState(node.state)
      ? "warning"
      : "grid";

const prevCalls = new Map<string, string>();
watch(
  () => props.calls,
  (calls) => {
    const next = new Map<string, string>();
    (calls ?? []).forEach((call, i) => {
      if (!call?.agentId || !call?.toolId) return;
      const id = callLinkId(call, i);
      const sig = `${call.state ?? ""}:${call.direction ?? ""}:${call.timestamp ?? ""}:${call.pulse ? 1 : 0}`;
      next.set(id, sig);
      const old = prevCalls.get(id);
      if (old !== undefined && old !== sig && (isActiveCallState(call.state) || call.direction === "answer")) {
        void nextTick(() => pulseCall(id, { direction: call.direction, state: call.state, loop: false }));
      }
    });
    prevCalls.clear();
    for (const [k, v] of next) prevCalls.set(k, v);
  },
  { deep: true },
);

defineExpose<J3AgentGraphMethods>({ fit, focusNode, pulseCall });
</script>

<template>
  <section
    class="j3-agent-graph"
    data-j3-cmp="J3AgentGraph"
    :data-j3-view="internalView"
    :data-j3-density="model.resolvedDensity"
    :data-j3-selectable="String(selectable)"
    :aria-label="label"
  >
    <header class="j3-agent-graph-bar">
      <div class="j3-agent-graph-summary">
        <span class="j3-agent-graph-count">
          {{ model.counts.agents }} {{ model.counts.agents === 1 ? "agent" : "agents" }} ·
          {{ model.counts.tools }} {{ model.counts.tools === 1 ? "tool" : "tools" }}
        </span>
        <J3Status v-if="model.counts.needsYou > 0" state="needs-you" :count="model.counts.needsYou" :selectable="selectable" />
        <J3Status v-if="model.counts.failed > 0" state="failed" :count="model.counts.failed" :selectable="selectable" />
        <J3Status v-if="model.counts.working > 0" state="working" :count="model.counts.working" :selectable="selectable" />
      </div>
      <div class="j3-agent-graph-controls">
        <J3Segmented label="Filter agents" :items="filterItems" :model-value="internalFilter" :selectable="selectable" @update:model-value="setFilter" />
        <J3Segmented label="View mode" :items="viewItems" :model-value="internalView" :selectable="selectable" @update:model-value="setView" />
      </div>
    </header>

    <div v-if="model.attentionAgents.length > 0" class="j3-agent-graph-attention" role="group" :aria-label="`${label} flagged agents`">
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
          <J3Status :state="item.state as J3StatusState" size="sm" :selectable="selectable" />
          <span class="j3-agent-graph-flag-name">{{ item.name }}</span>
          <span v-if="item.attentionReason !== notRecorded" class="j3-agent-graph-flag-reason">· {{ item.attentionReason }}</span>
        </button>
      </div>
    </div>

    <div v-if="model.nodes.length === 0" class="j3-agent-graph-empty" role="status">
      <p>{{ model.counts.agents === 0 && model.counts.tools === 0 ? "No agents or tools recorded." : "No agents or tools match the current filter." }}</p>
      <J3Button v-if="model.counts.agents > 0 || model.counts.tools > 0" size="sm" :selectable="selectable" @click="setFilter('all')">Show all</J3Button>
    </div>

    <div v-else-if="internalView === 'graph'" class="j3-agent-graph-canvas">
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
        :controls="controls"
        :selectable="selectable"
        @select="onGraphSelect"
        @update:model-value="onGraphModelValue"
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
            <tr>
              <th scope="col">Agent</th>
              <th scope="col">Role</th>
              <th scope="col">State</th>
              <th scope="col">Model</th>
              <th scope="col">Tool calls</th>
              <th scope="col">Updated</th>
              <th scope="col">Attention</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in model.agentRows" :key="row.id" :class="{ 'j3-agent-graph-row--selected': selectedId === row.id }">
              <td>
                <button type="button" class="j3-agent-graph-row-btn" :aria-pressed="selectedId === row.id" @click="selectById(row.id)">{{ row.name }}</button>
              </td>
              <td>{{ row.role }}</td>
              <td>
                <J3Status v-if="row.stateRecorded" :state="row.state as J3StatusState" size="sm" :selectable="selectable" />
                <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
              </td>
              <td>{{ row.model }}</td>
              <td>
                <ul v-if="row.calls.length" class="j3-agent-graph-call-list">
                  <li v-for="c in row.calls" :key="c.id">
                    <span>{{ c.toolName }}</span>
                    <span class="j3-agent-graph-call-meta">({{ c.direction }} · {{ c.stateRecorded ? c.state : notRecorded }} · {{ c.duration }})</span>
                  </li>
                </ul>
                <span v-else class="j3-agent-graph-unrecorded">None</span>
              </td>
              <td>{{ row.updatedAt }}</td>
              <td>{{ row.attentionReason }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="model.toolRows.length" class="j3-agent-graph-table-wrap" tabindex="0">
        <table class="j3-agent-graph-table">
          <caption>Tools</caption>
          <thead>
            <tr>
              <th scope="col">Tool</th>
              <th scope="col">Kind</th>
              <th scope="col">State</th>
              <th scope="col">Calls</th>
              <th scope="col">Endpoint</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tool in model.toolRows" :key="tool.id" :class="{ 'j3-agent-graph-row--selected': selectedId === tool.id }">
              <td>
                <button type="button" class="j3-agent-graph-row-btn" :aria-pressed="selectedId === tool.id" @click="selectById(tool.id)">{{ tool.name }}</button>
              </td>
              <td>{{ tool.kind }}</td>
              <td>
                <J3Status v-if="tool.stateRecorded" :state="tool.state as J3StatusState" size="sm" :selectable="selectable" />
                <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
              </td>
              <td class="j3-agent-graph-num">{{ tool.callCount }}</td>
              <td>{{ tool.endpoint }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="selectedAgent || selectedTool" class="j3-agent-graph-detail" aria-live="polite">
      <div class="j3-agent-graph-detail-head">
        <div class="j3-agent-graph-detail-title">
          <strong>{{ selectedAgent ? selectedAgent.name : selectedTool!.name }}</strong>
          <J3Status
            v-if="selectedAgent ? selectedAgent.stateRecorded : selectedTool!.stateRecorded"
            :state="(selectedAgent ? selectedAgent.state : selectedTool!.state) as J3StatusState"
            size="sm"
            :selectable="selectable"
          />
          <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
        </div>
        <div class="j3-agent-graph-detail-actions">
          <J3Button v-if="internalView === 'list'" size="sm" :selectable="selectable" @click="showSelectedInGraph">Show in graph</J3Button>
          <J3Button size="sm" :selectable="selectable" @click="clearSelection">Clear</J3Button>
        </div>
      </div>
      <dl class="j3-agent-graph-dl">
        <div v-for="[k, v] in detailPairs" :key="k">
          <dt>{{ k }}</dt>
          <dd>{{ v }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
