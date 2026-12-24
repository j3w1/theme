<script setup lang="ts">
import { J3Graph, J3ScrollArea, J3Stack } from "@j3w1/ui";
import GraphExample from "../J3Graph.vue";
import { groups, links, nodes } from "./agents-map";
import AgentLayout from "./AgentLayout.vue";
</script>

<template>
  <J3Stack>
    <GraphExample />
    <h3>Agents map · responsive layout</h3>
    <p>Hover or focus an agent to trace the reporting chain. Zoom in, then pause the Director to keep your view or swap workers to see the new routes. Press F inside the map to fit. Link an offline agent to see which route failed.</p>
    <AgentLayout />
    <h3>Agents map: fixed layout, fan-out trunk</h3>
    <p>An agents map at 1,440 px. The Director's links leave by one shared trunk; arrivals from different sources keep their own ports; no line runs through a card.</p>
    <J3ScrollArea class="map" horizontal label="Agents map, scrolls sideways">
      <J3Graph
        class="map-graph"
        label="Agents map"
        layout="fixed"
        density="compact"
        :controls="false"
        :nodes="nodes"
        :links="links"
        :groups="groups"
        :height="550"
      />
    </J3ScrollArea>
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
