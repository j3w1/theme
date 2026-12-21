<script setup lang="ts">
import { J3Status, J3Table, type J3TableColumn } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
  { key: "amount", label: "Amount", numeric: true, money: true, currency: "USD" },
  { key: "state", label: "State" },
];

const rows = [
  { id: "R14", label: "Red labels", count: 18, amount: 1240, state: "review" },
  { id: "R15", label: "Packing slips", count: 8, amount: -318.5, state: "queued" },
  { id: "R16", label: "Shelf markers", count: 42, amount: 640, kind: "fee", state: "ok" },
];
</script>

<template>
  <J3Table label="Order totals" :columns="columns" :rows="rows">
    <template #cell="{ column, value }">
      <J3Status v-if="typeof column === 'object' && column.key === 'state'" size="sm" :state="String(value) as 'review' | 'queued' | 'ok'" />
      <template v-else>{{ value }}</template>
    </template>
  </J3Table>
</template>
