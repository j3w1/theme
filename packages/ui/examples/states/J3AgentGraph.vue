<script setup lang="ts">
import { ref } from "vue";
import { J3AgentGraph, J3Stack, type J3AgentGraphAgent, type J3AgentGraphCall, type J3AgentGraphTool } from "@j3w1/ui";

const selected = ref<string | undefined>("a2");

const partialAgents: J3AgentGraphAgent[] = [
  { id: "a1", name: "Triage agent", state: "needs-you", attentionReason: "Needs owner confirmation" },
  { id: "a2", name: "Unrecorded telemetry" },
  { id: "a3", name: "Deploy check", role: "Verifier", state: "failed", attentionReason: "Exit code 1" },
];

const partialTools: J3AgentGraphTool[] = [
  { id: "t1", name: "GitHub API", kind: "api", state: "ok" },
  { id: "t2", name: "Unknown webhook" },
];

const partialCalls: J3AgentGraphCall[] = [
  { id: "p1", agentId: "a1", toolId: "t1", direction: "call", state: "calling" },
  { id: "p2", agentId: "a2", toolId: "t2" },
  { id: "p3", agentId: "a3", toolId: "t1", direction: "call", state: "failed" },
];
</script>

<template>
  <J3Stack>
    <J3AgentGraph
      v-model="selected"
      label="Table fallback with unrecorded values"
      view="list"
      :agents="partialAgents"
      :tools="partialTools"
      :calls="partialCalls"
    />
    <J3AgentGraph label="Empty agent graph" :agents="[]" :tools="[]" :calls="[]" />
  </J3Stack>
</template>
