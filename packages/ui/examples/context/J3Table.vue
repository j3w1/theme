<script setup lang="ts">
import { J3Table, type J3TableColumn } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "label", label: "Order" },
  { key: "count", label: "Qty", numeric: true },
];
</script>

<template>
  <div class="tables">
    <J3Table label="Empty orders" :columns="columns" :rows="[]" empty="No rows to display." />
    <J3Table label="Loading orders" :columns="columns" :rows="[]" loading />
  </div>
</template>

<style scoped>
.tables {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 240px));
  gap: var(--v5-size-space-16);
}
</style>
