<script setup lang="ts">
import { J3Board, type J3BoardColumn } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const full: J3BoardColumn[] = [
  { label: "Building", limit: 2, items: [{ id: "Q08", label: "Batch imports" }, { id: "Q09", label: "Align date filters" }] },
  { label: "Review", limit: 2, items: [{ id: "Q07", label: "Test offline export" }] },
];
const queue: J3BoardColumn[] = [
  { label: "Queue", limit: 4, items: [{ id: "Q14", label: "Inspect slow queries" }, { id: "Q17", label: "Document retries" }] },
];
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>At capacity</small>
      <div class="docs-state-render">
        <J3Board :columns="full" data-j3-component="J3Board" data-j3-state="at-capacity" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Read only</small>
      <div class="docs-state-render">
        <J3Board :columns="queue" disabled />
      </div>
    </div>
  </StateGrid>
</template>
