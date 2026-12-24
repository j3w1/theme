<script setup lang="ts">
import { J3Table, type J3TableColumn } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const columns: J3TableColumn[] = [
  { key: "id", label: "Component" },
  { key: "family", label: "Family" },
  { key: "priority", label: "Priority" },
  { key: "states", label: "States", numeric: true },
];
const rows = [
  { id: "tabs", family: "navigation", priority: "R1", states: 7 },
  { id: "menu", family: "navigation", priority: "R1", states: 8 },
  { id: "table", family: "display", priority: "R1", states: 8 },
  { id: "chart", family: "display", priority: "R2", states: 0 },
];
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Static rows (no hover fill)</small>
      <div class="docs-state-render">
        <J3Table class="hug" label="Components" :columns="columns" :rows="rows" />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.hug {
  width: fit-content;
  max-width: 100%;
}
</style>
