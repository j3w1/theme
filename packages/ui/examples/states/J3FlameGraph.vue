<script setup lang="ts">
import { J3FlameGraph } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3FlameGraph loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3FlameGraph :items="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3FlameGraph error="Could not load run timings." />
      </div>
    </div>
  </StateGrid>
</template>
