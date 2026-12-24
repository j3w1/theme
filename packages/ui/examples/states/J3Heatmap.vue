<script setup lang="ts">
import { J3Heatmap } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3Heatmap loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3Heatmap :items="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Heatmap error="Could not load the report." />
      </div>
    </div>
  </StateGrid>
</template>
