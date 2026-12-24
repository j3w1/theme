<script setup lang="ts">
import { ref } from "vue";
import { J3DataTable, J3ErrorState, J3Progress, type J3TableColumn } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "State" },
];
const orders = [
  { id: "R14", label: "Red labels", count: 18, state: "review", date: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", date: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", date: "Dec 11" },
];
const note = ref("");
</script>

<template>
  <div class="refresh">
    <J3DataTable stack label="Shipping queue" :columns="columns" :rows="orders" data-j3-component="J3DataTable" data-j3-state="rest" />
    <J3Progress class="track" label="Refreshing table rows" />
    <J3ErrorState inline retry title="Could not refresh table rows" @retry="note = 'Retry requested'" />
  </div>
  <small v-if="note" role="status">{{ note }}</small>
</template>

<style scoped>
.refresh {
  display: grid;
  gap: var(--v5-size-space-12);
  min-width: 0;
}

.track {
  width: min(100%, 290px);
}

.track :deep(small) {
  display: none;
}
</style>
