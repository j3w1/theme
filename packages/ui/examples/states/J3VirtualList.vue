<script setup lang="ts">
import { J3EmptyState, J3VirtualList } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const events = Array.from({ length: 10000 }, (_, index) => `#${String(index + 1).padStart(5, "0")}  event.tokens.verified  ok`);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Windowed rows</small>
      <div class="docs-state-render">
        <J3VirtualList :items="events" :height="104" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty list</small>
      <div class="docs-state-render">
        <J3EmptyState title="No events" />
      </div>
    </div>
  </StateGrid>
</template>
