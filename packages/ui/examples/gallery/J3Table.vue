<script setup lang="ts">
import { J3Table, type J3TableColumn } from "@j3w1/ui";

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
  <J3Table label="Component inventory" :columns="columns" :rows="rows" />
</template>
