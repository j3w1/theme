<script setup lang="ts">
import { J3Checkbox, J3Table, type J3TableColumnObject } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const columns: J3TableColumnObject[] = [
  { key: "pick", label: "" },
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
];
</script>

<template>
  <!-- One row each, in a plain J3Table as on v1.38's page: J3DataTable adds its toolbar and sort buttons. -->
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Selected row (checked, lift)</small>
      <div class="docs-state-render">
        <J3Table class="hug" label="Selected rows" :columns="columns" :rows="[{ id: 'R14', label: 'Red labels', count: 18 }]" :selected="['R14']">
          <template #cell="{ column, value }">
            <J3Checkbox v-if="typeof column === 'object' && column.key === 'pick'" :model-value="true" label="R14" />
            <template v-else>{{ value }}</template>
          </template>
        </J3Table>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Clickable hover (#0d0707 lift)</small>
      <div class="docs-state-render">
        <J3Table class="hug held-hover" label="Clickable rows" :columns="columns" :rows="[{ id: 'R15', label: 'Packing slips', count: 8 }]">
          <template #cell="{ column, value }">
            <J3Checkbox v-if="typeof column === 'object' && column.key === 'pick'" :model-value="false" label="R15" />
            <template v-else>{{ value }}</template>
          </template>
        </J3Table>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.hug {
  width: fit-content;
  max-width: 100%;
}

/* A picture cannot hold a pointer: this paints J3DataTable's row under one, as v1.38's page does (html:6167). */
.held-hover :deep(tbody td) {
  background-color: var(--color-v5-hover);
  color: var(--color-v5-heading);
}
</style>
