<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3DataTable, type J3TableColumn, type J3TableRowKey, type J3TableSort } from "@j3w1/ui";

const columns: J3TableColumn[] = [
  { key: "id", label: "Component", filter: "text" },
  { key: "group", label: "Group", filter: ["Navigation", "Data display", "Actions"] },
  { key: "states", label: "States", numeric: true },
];

const rows = [
  { id: "J3Tabs", group: "Navigation", states: 7 },
  { id: "J3Table", group: "Data display", states: 5 },
  { id: "J3DataTable", group: "Data display", states: 8 },
  { id: "J3Button", group: "Actions", states: 6 },
  { id: "J3Menu", group: "Navigation", states: 4 },
  { id: "J3IconButton", group: "Actions", states: 5 },
];

const sort = ref<J3TableSort>({ key: "id", direction: "desc" });
const selected = ref<J3TableRowKey[]>(["J3Tabs"]);
const filters = ref<Record<string, string | number>>({ id: "tab", group: "" });
const message = ref("");
</script>

<template>
  <J3DataTable
    label="Component states"
    :columns="columns"
    :rows="rows"
    filterable
    select-rows
    :page-size="2"
    v-model:sort="sort"
    v-model:selected="selected"
    v-model:filters="filters"
  >
    <template #bulk>
      <J3Button variant="tertiary" @click="message = selected.join(', ')">Show names</J3Button>
      <small role="status">{{ message }}</small>
    </template>
  </J3DataTable>
</template>
