<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { J3Button, J3Cluster, J3Graph, J3Stack, type J3GraphMethods, type J3GraphNodeId } from "@j3w1/ui";
import GraphExample from "../J3Graph.vue";
import { groups, links, nodes } from "./agents-map";
import AgentLayout from "./AgentLayout.vue";

const selected = ref<J3GraphNodeId>("co-1177");
const fleetGraph = useTemplateRef<J3GraphMethods>("fleetGraph");

function triggerHandoff(): void {
  fleetGraph.value?.pulse("handoff-1177");
}
</script>

<template>
  <J3Stack>
    <GraphExample />
    <h3>Agents map · responsive layout</h3>
    <p>Hover or focus an agent to trace the reporting chain. Zoom in, fold or open the team to keep other cards in place, or swap workers to see the new routes. Press F inside the map to fit. Link an offline agent to see which route failed.</p>
    <AgentLayout />
    <h3>Agents map: top-down lead, shared trunk and worker fleet</h3>
    <p>The opened lead sits at the top with nothing above it, its orchestrators stand in one row on a shared trunk, and each orchestrator's workers list below it on one thin left line (at most three, then +N more). On phones the whole map reads as an indented list. Trigger a handoff to run one short light along the line while working marks tick on one shared clock.</p>
    <J3Cluster>
      <J3Button @click="triggerHandoff">Trigger handoff</J3Button>
    </J3Cluster>
    <J3Graph
      ref="fleetGraph"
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
