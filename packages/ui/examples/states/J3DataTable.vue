<script setup lang="ts">
import { J3Checkbox, J3DataTable, J3Table, type J3TableColumnObject } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const columns: J3TableColumnObject[] = [
  { key: "pick", label: "" },
  { key: "label", label: "Order" },
  { key: "count", label: "Items", numeric: true },
];
</script>

<template>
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
      <div class="docs-state-render docs-state-render--hover">
        <J3DataTable
          class="hug plain"
          select-rows
          label="Clickable rows"
          :columns="columns.slice(1).map((column) => ({ ...column, sortable: false }))"
          :rows="[{ id: 'R15', label: 'Packing slips', count: 8 }]"
        />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.hug {
  width: fit-content;
  max-width: 100%;
}

/* As on v1.38's page: one row under a plain header, without sort buttons or the table's toolbar. */
.plain :deep(:is(.j3-data-table-toolbar, thead .j3-checkbox)) {
  display: none;
}

/* v1.38's page draws this row in a plain J3Table, whose header text and lines are smaller. The row stays J3DataTable's. */
.plain :deep(thead th) {
  font-size: var(--v5-type-font-caption);
  line-height: var(--v5-type-leading-ui);
}
</style>
