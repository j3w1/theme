<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import {
  J3Button, J3Cluster, J3Graph, J3Stack, J3Text,
  type J3GraphGroup, type J3GraphLegendItem, type J3GraphLink, type J3GraphMethods, type J3GraphNode, type J3GraphNodeId,
} from "@j3w1/ui";

const graph = useTemplateRef<J3GraphMethods>("graph");
const selected = ref<J3GraphNodeId>("plan");
const note = ref("One pulse per click");
const groups: J3GraphGroup[] = [
  { id: "lead", label: "Routing", nodes: ["plan"] },
  { id: "work", label: "Workspace", nodes: ["review"] },
  { id: "design", label: "Documentation", parent: "work", nodes: ["docs"] },
];
const nodes: J3GraphNode[] = [
  { id: "plan", label: "Planner", role: "Lead", model: "Opus", state: "working", time: "14:15", counts: "2 open", x: 0, y: 20 },
  { id: "review", label: "Verifier", role: "Scout", model: "Neon", state: "review", time: "14:18", counts: "4 checks", x: 330, y: 20 },
  { id: "docs", label: "Docs", role: "Designer", model: "Astra", state: "queued", time: "14:20", counts: "1 revision", x: 330, y: 226 },
];
const links: J3GraphLink[] = [
  { id: "review", from: "plan", to: "review", label: "Review" },
  { id: "publish", from: "review", to: "docs", label: "Check" },
  { id: "draft", from: "plan", to: "docs", label: "Draft", pulse: true },
];
const legend: J3GraphLegendItem[] = [
  { state: "working", label: "Working" },
  { state: "review", label: "Review" },
  { state: "queued", label: "Queued" },
];

function pulse(): void {
  note.value = graph.value?.pulse("review") ? "Signal sent" : "Reduced motion · Review selected";
}
</script>

<template>
  <J3Stack>
    <J3Graph
      ref="graph"
      v-model="selected"
      :nodes="nodes"
      :groups="groups"
      :links="links"
      :legend="legend"
      :height="520"
    >
      <template #title="{ node }">{{ node.label }}</template>
      <template #time="{ node }">{{ node.time }}</template>
      <template #meta="{ node }">{{ node.model }} · {{ node.role }}</template>
      <template #counts="{ node }">{{ node.counts }}</template>
    </J3Graph>
    <J3Cluster>
      <J3Button @click="pulse">Pulse Review</J3Button>
      <J3Text :text="note" />
    </J3Cluster>
  </J3Stack>
</template>
