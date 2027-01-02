<script setup lang="ts">
import { ref } from "vue";
import { J3Graph, J3Stack, type J3GraphNodeId } from "@j3w1/ui";
import GraphExample from "../J3Graph.vue";
import { groups, links, nodes } from "./agents-map";
import AgentLayout from "./AgentLayout.vue";

const selected = ref<J3GraphNodeId>("co-750");
</script>

<template>
  <J3Stack>
    <GraphExample />
    <h3>Agents map · responsive layout</h3>
    <p>Hover or focus an agent to trace the reporting chain. Zoom in, fold or open the team to keep other cards in place, or swap workers to see the new routes. Press F inside the map to fit. Link an offline agent to see which route failed.</p>
    <AgentLayout />
    <h3>Agents map: fixed layout, shared trunk</h3>
    <p>One vertical trunk leaves the Director with horizontal buses and short straight drops into each row and group frame. Click any card to highlight its path, or use Zoom and Fit to view on narrow screens.</p>
    <J3Graph
      v-model="selected"
      label="Agents map"
      layout="fixed"
      density="compact"
      :nodes="nodes"
      :links="links"
      :groups="groups"
      :height="460"
    />
  </J3Stack>
</template>

<style scoped>
h3 {
  margin: 0;
  color: var(--color-v5-heading);
  font-size: var(--v5-type-font-h3);
  line-height: var(--v5-type-leading-heading);
}

p {
  max-width: 78ch;
  margin: 10px 0;
  line-height: 22px;
}
</style>
