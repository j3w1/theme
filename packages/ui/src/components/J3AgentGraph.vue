<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { useSelectable } from "../config";
import {
  agentGraphDefaults,
  type J3AgentGraphAgent,
  type J3AgentGraphEvents,
  type J3AgentGraphFilter,
  type J3AgentGraphMethods,
  type J3AgentGraphProps,
  type J3AgentGraphPulseOptions,
  type J3AgentGraphSelection,
  type J3AgentGraphTool,
  type J3AgentGraphView,
} from "../metadata/agent-graph";
import type { J3GraphMethods, J3GraphNode, J3GraphNodeId } from "../metadata/graph";
import {
  buildAgentGraphModel,
  callLinkId,
  callPulseSignalColor,
  isActiveCallState,
  isAttentionAgentState,
  NOT_RECORDED_LABEL,
  type AgentGraphAgentRow,
  type AgentGraphToolRow,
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

const props = withDefaults(defineProps<J3AgentGraphProps>(), agentGraphDefaults);
const emit = defineEmits<J3AgentGraphEvents>();

const selectable = useSelectable("content", () => props.selectable);
const graphRef = ref<J3GraphMethods | null>(null);

const internalSelected = ref<string | undefined>(props.modelValue);
const internalView = ref<J3AgentGraphView>(props.view);
const internalFilter = ref<J3AgentGraphFilter>(props.filter);

watch(
  () => props.modelValue,
  (val) => {
    internalSelected.value = val;
  },
);
watch(
  () => props.view,
  (val) => {
    internalView.value = val;
  },
);
watch(
  () => props.filter,
  (val) => {
    internalFilter.value = val;
  },
);

const selectedId = computed<string | undefined>(() =>
  props.modelValue !== undefined ? props.modelValue : internalSelected.value,
);
const activeView = computed<J3AgentGraphView>(() => internalView.value);
const activeFilter = computed<J3AgentGraphFilter>(() => internalFilter.value);

const notRecorded = computed(() => props.notRecordedLabel?.trim() || NOT_RECORDED_LABEL);

const model = computed(() =>
  buildAgentGraphModel({
    agents: props.agents,
    tools: props.tools,
    calls: props.calls,
    groups: props.groups,
    filter: activeFilter.value,
    selectedId: selectedId.value,
    density: props.density,
    notRecordedLabel: notRecorded.value,
  }),
);

const agentById = computed(() => {
  const map = new Map<string, J3AgentGraphAgent>();
  for (const agent of props.agents ?? []) {
    if (agent?.id && !map.has(agent.id)) map.set(agent.id, agent);
  }
  return map;
});

const toolById = computed(() => {
  const map = new Map<string, J3AgentGraphTool>();
  for (const tool of props.tools ?? []) {
    if (tool?.id && !map.has(tool.id)) map.set(tool.id, tool);
  }
  return map;
});

const selectedAgentRow = computed<AgentGraphAgentRow | null>(() => {
  if (!selectedId.value) return null;
  return model.value.agentRows.find((r) => r.id === selectedId.value) ?? null;
});

const selectedToolRow = computed<AgentGraphToolRow | null>(() => {
  if (!selectedId.value) return null;
  return model.value.toolRows.find((r) => r.id === selectedId.value) ?? null;
});

const filterItems = computed(() => [
  { value: "all", label: `All (${model.value.counts.agents})` },
  {
    value: "attention",
    label: `Attention (${model.value.counts.needsYou + model.value.counts.failed})`,
  },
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
  const value: J3AgentGraphFilter =
    next === "attention" || next === "active" ? next : "all";
  internalFilter.value = value;
  emit("update:filter", value);
}

function selectById(id: string): void {
  const kind = model.value.nodeKindById.get(id) ?? (toolById.value.has(id) ? "tool" : "agent");
  internalSelected.value = id;
  emit("update:modelValue", id);
  const selection: J3AgentGraphSelection =
    kind === "tool"
      ? { kind: "tool", id, tool: toolById.value.get(id) }
      : { kind: "agent", id, agent: agentById.value.get(id) };
  emit("select", selection);
}

function clearSelection(): void {
  internalSelected.value = undefined;
  emit("update:modelValue", undefined);
}

function onGraphSelect(node: J3GraphNode): void {
  const id = node.id != null ? String(node.id) : "";
  if (!id) return;
  selectById(id);
}

function onGraphModelValue(value: J3GraphNodeId): void {
  const id = String(value);
  if (id === selectedId.value) return;
  selectById(id);
}

function focusNode(id: string): boolean {
  const index = model.value.nodes.findIndex((n) => String(n.id) === id);
  if (index < 0) return false;
  selectById(id);
  if (activeView.value === "graph") {
    graphRef.value?.focus(index);
  }
  return true;
}

function jumpToAttention(id: string): void {
  if (!model.value.nodeKindById.has(id) && activeFilter.value !== "all") {
    setFilter("all");
  }
  void nextTick(() => {
    focusNode(id);
  });
}

function showSelectedInGraph(): void {
  const id = selectedId.value;
  setView("graph");
  if (!id) return;
  void nextTick(() => {
    focusNode(id);
  });
}

function pulseCall(callId: string, options?: J3AgentGraphPulseOptions): boolean {
  const linkId = model.value.callLinkIdByCallId.get(callId) ?? callId;
  if (!graphRef.value) return false;
  const color = callPulseSignalColor(options?.state, options?.direction);
  return graphRef.value.pulse(linkId, { color, loop: Boolean(options?.loop) });
}

function fit(): void {
  graphRef.value?.fit();
}

function nodeIcon(node: J3GraphNode): string {
  const id = node.id != null ? String(node.id) : "";
  if (model.value.nodeKindById.get(id) === "tool") return "terminal";
  if (isAttentionAgentState(node.state)) return "warning";
  return "grid";
}

// Trigger a short one-shot pulse whenever a call enters calling/answering state or toggles direction.
const prevCallSignatures = new Map<string, string>();
watch(
  () => props.calls,
  (calls) => {
    const nextSignatures = new Map<string, string>();
    (calls ?? []).forEach((call, index) => {
      if (!call?.agentId || !call?.toolId) return;
      const id = callLinkId(call, index);
      const sig = `${call.state ?? ""}:${call.direction ?? ""}:${call.timestamp ?? ""}:${call.pulse ? "1" : "0"}`;
      nextSignatures.set(id, sig);
      const prev = prevCallSignatures.get(id);
      if (prev !== undefined && prev !== sig && (isActiveCallState(call.state) || call.direction === "answer")) {
        void nextTick(() => {
          pulseCall(id, { direction: call.direction, state: call.state, loop: false });
        });
      }
    });
    prevCallSignatures.clear();
    for (const [k, v] of nextSignatures) prevCallSignatures.set(k, v);
  },
  { deep: true },
);

defineExpose<J3AgentGraphMethods>({
  fit,
  focusNode,
  pulseCall,
});
</script>

<template>
  <section
    class="j3-agent-graph"
    data-j3-cmp="J3AgentGraph"
    :data-j3-view="activeView"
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
        <J3Status
          v-if="model.counts.needsYou > 0"
          state="needs-you"
          :count="model.counts.needsYou"
          :selectable="selectable"
        />
        <J3Status
          v-if="model.counts.failed > 0"
          state="failed"
          :count="model.counts.failed"
          :selectable="selectable"
        />
        <J3Status
          v-if="model.counts.working > 0"
          state="working"
          :count="model.counts.working"
          :selectable="selectable"
        />
      </div>

      <div class="j3-agent-graph-controls">
        <J3Segmented
          label="Filter agents"
          :items="filterItems"
          :model-value="activeFilter"
          :selectable="selectable"
          @update:model-value="setFilter"
        />
        <J3Segmented
          label="View mode"
          :items="viewItems"
          :model-value="activeView"
          :selectable="selectable"
          @update:model-value="setView"
        />
      </div>
    </header>

    <div
      v-if="model.attentionAgents.length > 0"
      class="j3-agent-graph-attention"
      role="region"
      aria-label="Agents needing attention"
    >
      <span class="j3-agent-graph-attention-label">Flagged now</span>
      <div class="j3-agent-graph-attention-list">
        <button
          v-for="item in model.attentionAgents"
          :key="item.id"
          type="button"
          class="j3-agent-graph-flag"
          :class="{
            'j3-agent-graph-flag--needs-you': item.needsYou,
            'j3-agent-graph-flag--failed': item.failed,
            'j3-agent-graph-flag--selected': selectedId === item.id,
          }"
          :aria-pressed="String(selectedId === item.id)"
          @click="jumpToAttention(item.id)"
        >
          <J3Status :state="item.state as J3StatusState" size="sm" :selectable="selectable" />
          <span class="j3-agent-graph-flag-name">{{ item.name }}</span>
          <span
            v-if="item.attentionReason !== notRecorded"
            class="j3-agent-graph-flag-reason"
          >
            · {{ item.attentionReason }}
          </span>
        </button>
      </div>
    </div>

    <div v-if="model.nodes.length === 0" class="j3-agent-graph-empty" role="status">
      <p v-if="model.counts.agents === 0 && model.counts.tools === 0">
        No agents or tools recorded.
      </p>
      <template v-else>
        <p>No agents or tools match the current filter.</p>
        <J3Button size="sm" :selectable="selectable" @click="setFilter('all')">
          Show all
        </J3Button>
      </template>
    </div>

    <div v-else-if="activeView === 'graph'" class="j3-agent-graph-canvas">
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
          <J3Icon
            :name="nodeIcon(node)"
            :size="model.resolvedDensity === 'compact' ? 10 : 14"
            :selectable="selectable"
          />
        </template>
      </J3Graph>
    </div>

    <div
      v-else
      class="j3-agent-graph-tables"
      role="region"
      aria-label="Agent and tool call table"
    >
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
            <tr
              v-for="row in model.agentRows"
              :key="row.id"
              :class="{
                'j3-agent-graph-row--selected': selectedId === row.id,
                'j3-agent-graph-row--attention': row.attention,
              }"
            >
              <td>
                <button
                  type="button"
                  class="j3-agent-graph-row-btn"
                  :aria-pressed="String(selectedId === row.id)"
                  @click="selectById(row.id)"
                >
                  {{ row.name }}
                </button>
              </td>
              <td>{{ row.role }}</td>
              <td>
                <J3Status
                  v-if="row.stateRecorded"
                  :state="row.state as J3StatusState"
                  size="sm"
                  :selectable="selectable"
                />
                <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
              </td>
              <td>{{ row.model }}</td>
              <td>
                <ul v-if="row.calls.length > 0" class="j3-agent-graph-call-list">
                  <li v-for="call in row.calls" :key="call.id">
                    <span>{{ call.toolName }}</span>
                    <span class="j3-agent-graph-call-meta">
                      ({{ call.direction }} · {{ call.stateRecorded ? call.state : notRecorded }} · {{ call.duration }})
                    </span>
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

      <div v-if="model.toolRows.length > 0" class="j3-agent-graph-table-wrap" tabindex="0">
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
            <tr
              v-for="tool in model.toolRows"
              :key="tool.id"
              :class="{ 'j3-agent-graph-row--selected': selectedId === tool.id }"
            >
              <td>
                <button
                  type="button"
                  class="j3-agent-graph-row-btn"
                  :aria-pressed="String(selectedId === tool.id)"
                  @click="selectById(tool.id)"
                >
                  {{ tool.name }}
                </button>
              </td>
              <td>{{ tool.kind }}</td>
              <td>
                <J3Status
                  v-if="tool.stateRecorded"
                  :state="tool.state as J3StatusState"
                  size="sm"
                  :selectable="selectable"
                />
                <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
              </td>
              <td class="j3-agent-graph-num">{{ tool.callCount }}</td>
              <td>{{ tool.endpoint }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <aside
      v-if="selectedAgentRow || selectedToolRow"
      class="j3-agent-graph-detail"
      aria-live="polite"
      aria-label="Selected node details"
    >
      <div class="j3-agent-graph-detail-head">
        <div class="j3-agent-graph-detail-title">
          <strong>{{ selectedAgentRow ? selectedAgentRow.name : selectedToolRow!.name }}</strong>
          <J3Status
            v-if="selectedAgentRow ? selectedAgentRow.stateRecorded : selectedToolRow!.stateRecorded"
            :state="(selectedAgentRow ? selectedAgentRow.state : selectedToolRow!.state) as J3StatusState"
            size="sm"
            :selectable="selectable"
          />
          <span v-else class="j3-agent-graph-unrecorded">{{ notRecorded }}</span>
        </div>
        <div class="j3-agent-graph-detail-actions">
          <J3Button
            v-if="activeView === 'list'"
            size="sm"
            :selectable="selectable"
            @click="showSelectedInGraph"
          >
            Show in graph
          </J3Button>
          <J3Button size="sm" :selectable="selectable" @click="clearSelection">
            Clear
          </J3Button>
        </div>
      </div>

      <dl v-if="selectedAgentRow" class="j3-agent-graph-dl">
        <div>
          <dt>Role</dt>
          <dd>{{ selectedAgentRow.role }}</dd>
        </div>
        <div>
          <dt>Model</dt>
          <dd>{{ selectedAgentRow.model }}</dd>
        </div>
        <div>
          <dt>Leads from</dt>
          <dd>{{ selectedAgentRow.parentName }}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{{ selectedAgentRow.updatedAt }}</dd>
        </div>
        <div>
          <dt>Attention</dt>
          <dd>{{ selectedAgentRow.attentionReason }}</dd>
        </div>
        <div>
          <dt>Calls</dt>
          <dd>{{ selectedAgentRow.calls.length }}</dd>
        </div>
      </dl>

      <dl v-else-if="selectedToolRow" class="j3-agent-graph-dl">
        <div>
          <dt>Kind</dt>
          <dd>{{ selectedToolRow.kind }}</dd>
        </div>
        <div>
          <dt>Endpoint</dt>
          <dd>{{ selectedToolRow.endpoint }}</dd>
        </div>
        <div>
          <dt>Recorded calls</dt>
          <dd>{{ selectedToolRow.callCount }}</dd>
        </div>
        <div>
          <dt>Active calls</dt>
          <dd>{{ selectedToolRow.activeCount }}</dd>
        </div>
        <div>
          <dt>Summary</dt>
          <dd>{{ selectedToolRow.summary }}</dd>
        </div>
      </dl>
    </aside>
  </section>
</template>
