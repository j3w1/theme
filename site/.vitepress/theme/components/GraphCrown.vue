<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";
import {
  J3Cluster, J3Graph, J3Icon, J3Link, J3ScrollArea, J3Status, J3Text,
  type J3GraphGroup, type J3GraphLink, type J3GraphNode, type J3GraphNodeId,
} from "@j3w1/ui";

/* The graph gallery page's second view, across the whole width. */

const selected = ref<J3GraphNodeId>("director");
const nodes: readonly J3GraphNode[] = [
  { id: "director", label: "Director", x: 390, y: 8, width: 250, state: "working", meta: "opus-5-5 · med", time: "16:18", counts: "18 agents", color: "primary" },
  { id: "concierge", label: "Concierge", x: 654, y: 8, width: 180, state: "idle", meta: "gpt-6-luna · low", time: "09:00", color: "rose" },
  { id: "renovation", label: "dev-renovation", x: 63, y: 46, width: 282, state: "working", meta: "opus-5-5 · high", time: "15:40", counts: "2 agents · 1 working · 1 finished", color: "string" },
  { id: "mockups", label: "Design previews", x: 79, y: 114, width: 266, state: "working", meta: "fable-5-2 · high", time: "16:02", color: "string" },
  { id: "colours", label: "Provider colours", x: 79, y: 164, width: 266, state: "ok", meta: "gemini-4-neon · low", time: "15:56", color: "string" },
  { id: "sourcing", label: "Supplier sourcing", x: 63, y: 216, width: 282, state: "unknown", meta: "opus-5-5 · med", time: "14:20", counts: "Last read", color: "string" },
  { id: "packing", label: "NP-1124 packing", x: 408, y: 133, width: 220, state: "working", meta: "sonnet-5-5 · med", time: "16:05", color: "#ace077" },
  { id: "sign", label: "Sign-in", x: 408, y: 203, width: 220, state: "waiting", meta: "gemini-4-neon · med", time: "15:52", color: "#ace077" },
  { id: "notes", label: "Orca 1.10 notes", x: 886, y: 46, width: 282, state: "working", meta: "gemini-4-neon · low", time: "16:10", color: "violet" },
  { id: "edge", label: "Edge link probe", x: 886, y: 116, width: 282, state: "ok", meta: "gpt-6.2-sol · low", time: "15:48", color: "violet" },
  { id: "dev", label: "platform-core", x: 10, y: 324, width: 625, state: "working", meta: "opus-5-5 · med", time: "15:00", counts: "5 agents · 3 working · 1 finished", color: "#07c1b0" },
  { id: "top", label: "#750 One top-bar style", x: 22, y: 400, width: 294, state: "working", meta: "gpt-6.2-sol · med", time: "15:30", counts: "2 agents · 1 working", color: "#07c1b0" },
  { id: "flicker", label: "#745 Waiting flicker", x: 341, y: 400, width: 294, state: "working", meta: "gpt-6.2-sol · med", time: "15:45", counts: "1 agent · 1 finished", color: "#07c1b0" },
  { id: "css", label: "Top bar CSS", x: 38, y: 474, width: 135, state: "working", meta: "", time: "15:36", color: "#07c1b0" },
  { id: "markers", label: "Diff markers", x: 180, y: 474, width: 136, state: "queued", meta: "", time: "16:12", color: "#07c1b0" },
  { id: "cap", label: "Cap height", x: 358, y: 468, width: 277, state: "ok", meta: "gemini-4-neon · low", time: "16:10", color: "#07c1b0" },
  { id: "pod", label: "pod", x: 670, y: 324, width: 306, state: "idle", meta: "opus-5-5 · med", time: "13:40", counts: "2 agents · 1 working · 1 failed", color: "text" },
  { id: "seat", label: "#669 Seat recovery", x: 682, y: 400, width: 294, state: "working", meta: "gpt-6.2-sol · med", time: "15:55", counts: "1 agent · 1 failed", color: "text" },
  { id: "orphan", label: "Orphan parenting", x: 698, y: 468, width: 278, state: "failed", meta: "gpt-6.2-sol · high", time: "16:08", color: "text" },
  { id: "self", label: "web-portal", x: 1014, y: 324, width: 206, state: "idle", meta: "", time: "14:40", color: "#ff5e98" },
  { id: "meta", label: "meta-ops", x: 1014, y: 380, width: 206, state: "idle", meta: "", time: "12:10", color: "green" },
];
const groups: readonly J3GraphGroup[] = [
  { id: "analysts", label: "ANALYSTS · 4", nodes: ["renovation", "mockups", "colours", "sourcing"], x: 41, y: 0, width: 315, height: 288 },
  { id: "desk", label: "PACKING DESK · 2", nodes: ["packing", "sign"], x: 386, y: 87, width: 252, height: 188 },
  { id: "scouts", label: "SCOUTS · 2", nodes: ["notes", "edge"], x: 864, y: 0, width: 315, height: 188 },
  { id: "development", label: "", nodes: ["dev", "top", "flicker", "css", "markers", "cap"], x: 0, y: 314, width: 645, height: 214 },
  { id: "agents", label: "", nodes: ["pod", "seat", "orphan"], x: 660, y: 314, width: 326, height: 208 },
];
const links: readonly J3GraphLink[] = [
  { id: "concierge", from: "director", to: "concierge", color: "primary" },
  { id: "renovation", from: "director", to: "renovation", color: "primary" },
  { id: "sourcing", from: "director", to: "sourcing", color: "primary" },
  { id: "packing", from: "director", to: "packing", color: "primary" },
  { id: "sign", from: "director", to: "sign", color: "primary" },
  { id: "notes", from: "director", to: "notes", color: "primary" },
  { id: "edge", from: "director", to: "edge", color: "primary" },
  { id: "mockups", from: "renovation", to: "mockups", color: "string" },
  { id: "colours", from: "renovation", to: "colours", color: "string" },
  { id: "dev", from: "director", to: "dev", color: "primary" },
  { id: "pod", from: "director", to: "pod", color: "primary" },
  { id: "self", from: "director", to: "self", color: "primary" },
  { id: "meta", from: "director", to: "meta", color: "primary" },
  { id: "top", from: "dev", to: "top", color: "#07c1b0" },
  { id: "flicker", from: "dev", to: "flicker", color: "#07c1b0" },
  { id: "css", from: "top", to: "css", color: "#07c1b0" },
  { id: "markers", from: "top", to: "markers", color: "#07c1b0" },
  { id: "cap", from: "flicker", to: "cap", color: "#07c1b0" },
  { id: "seat", from: "pod", to: "seat", color: "text" },
  { id: "orphan", from: "seat", to: "orphan", color: "text" },
];
</script>

<template>
  <h2>Fixed layout · compact nodes</h2>
  <J3Cluster>
    <J3Text kind="strong" text="18 agents + Director" />
    <J3Status state="waiting" label="1 waiting on j3w1" />
    <J3Status state="failed" label="1 failed" />
    <J3Link label="Return to examples" :href="withBase('/gallery-graph/')" />
  </J3Cluster>
  <J3ScrollArea class="map" horizontal label="Crown layout, scrolls sideways">
    <J3Graph
      v-model="selected"
      class="map-graph"
      label="Crown layout"
      density="compact"
      layout="fixed"
      :nodes="nodes"
      :groups="groups"
      :links="links"
      :height="550"
      :controls="false"
    >
      <template #glyph="{ node }"><J3Icon :name="node.id === 'director' ? 'rm-star' : 'rm-diamond'" :size="10" /></template>
      <template #legend />
    </J3Graph>
  </J3ScrollArea>
  <J3Text kind="small" text="Illustrative snapshot · arrows move between nodes" />
</template>

<style scoped>
.map {
  max-width: 100%;
}

.map-graph {
  min-width: 1260px;
}

/* v1.38 draws the map larger on touch, so that its cards are easy to press. */
@media (pointer: coarse) {
  .map-graph {
    min-width: 1500px;
  }

  .map-graph :deep(.j3-graph) {
    min-height: 720px;
  }
}
</style>
