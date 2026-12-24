<script setup lang="ts">
import { J3EmptyState, J3VirtualList } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const batches = Array.from({ length: 42 }, (_, i) => `Batch ${i + 1}`);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Windowed rows</small>
      <div class="docs-state-render"><J3VirtualList :items="batches" :height="104" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Empty list</small>
      <div class="docs-state-render"><J3EmptyState title="No events" /></div>
    </div>
  </StateGrid>
</template>
