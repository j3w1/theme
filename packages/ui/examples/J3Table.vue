<script setup lang="ts">
import { J3Status, J3Table, type J3StatusState, type J3TableColumn } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "id", label: "Order" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "boxes", label: "Boxes", numeric: true },
];
const rows: { id: string; city: string; boxes: number; state: J3StatusState }[] = [
  { id: "R14", city: "Arequipa", boxes: 18, state: "working" },
  { id: "R15", city: "Lima", boxes: 6, state: "review" },
  { id: "R16", city: "Cusco", boxes: 25, state: "failed" },
  { id: "R17", city: "Piura", boxes: 12, state: "ok" },
  { id: "R18", city: "Tacna", boxes: 4, state: "queued" },
  { id: "R19", city: "Iquitos", boxes: 16, state: "idle" },
  { id: "R20", city: "Trujillo", boxes: 9, state: "working" },
  { id: "R21", city: "Chiclayo", boxes: 21, state: "ok" },
];
const tables = [
  { title: "Today’s pickups", label: "Today", rows: rows.slice(0, 4) },
  { title: "Weekly dispatches", label: "This week", rows },
];
</script>

<template>
  <div class="tables">
    <div v-for="table in tables" :key="table.label" class="table">
      <h4>{{ table.title }}</h4>
      <J3Table :label="table.label" :columns="columns" :rows="table.rows">
        <template #cell="{ column, value }">
          <J3Status v-if="typeof column === 'object' && column.key === 'state'" size="sm" :state="value as J3StatusState" />
          <template v-else>{{ value }}</template>
        </template>
      </J3Table>
    </div>
  </div>
</template>

<style scoped>
.tables,
.table {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--v5-size-space-16);
}
.table {
  gap: var(--v5-size-space-8);
}
h4 {
  margin: 0;
  color: var(--color-v5-heading);
  font: 700 var(--v5-type-font-h4) / var(--v5-type-leading-heading) var(--v5-type-mono);
}
</style>
