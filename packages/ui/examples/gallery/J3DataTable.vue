<script setup lang="ts">
import { ref } from "vue";
import { J3DataTable, J3Status, J3Text, type J3StatusState, type J3TableColumn, type J3TableRowKey } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "state", label: "State" },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18, state: "review", date: "Dec 12" },
  { id: "R15", label: "Packing slips", count: 8, state: "queued", date: "Dec 12" },
  { id: "R16", label: "Shelf markers", count: 42, state: "ok", date: "Dec 11" },
  { id: "R17", label: "Return labels", count: 6, state: "failed", date: "Dec 11" },
  { id: "R18", label: "Receipt rolls", count: 21, state: "ok", date: "Dec 10" },
];

const selected = ref<J3TableRowKey[]>([]);
const last = ref("");
</script>

<template>
  <J3DataTable
    v-model:selected="selected"
    label="Orders"
    :columns="columns"
    :rows="rows"
    select-rows
    filterable
    :page-size="3"
    @bulk="last = `Selected ${$event.join(', ')}`"
  >
    <template #cell="{ column, value }">
      <J3Status v-if="typeof column === 'object' && column.key === 'state'" :state="value as J3StatusState" />
      <J3Text v-else :text="value as string | number" />
    </template>
  </J3DataTable>
  <small v-if="last" role="status">{{ last }}</small>
</template>
