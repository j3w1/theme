<script setup lang="ts">
import { computed, ref } from "vue";
import { J3MonthPicker, type J3MonthSpan } from "@j3w1/ui";

const rows = [
  { id: "INV-2610", month: "2026-10", label: "October 2026", total: "$4,210" },
  { id: "INV-2611", month: "2026-11", label: "November 2026", total: "$5,890" },
  { id: "INV-2612", month: "2026-12", label: "December 2026", total: "$6,140" },
] as const;

const availableMonths = new Set<string>(rows.map((r) => r.month));
const filterMonths = ref<string[]>(["2026-11", "2026-12"]);
const filteredRows = computed(() =>
  filterMonths.value.length === 0 ? rows : rows.filter((r) => filterMonths.value.includes(r.month)),
);

const singleMonth = ref<string>("2026-12");
const spanMonths = ref<J3MonthSpan>({ start: "2026-10", end: "2026-12" });
</script>

<template>
  <div class="docs-month-filter">
    <J3MonthPicker
      v-model="filterMonths"
      label="Filter invoices by month"
      min="2026-01"
      max="2026-12"
      :disabled-months="(m) => !availableMonths.has(m)"
    />
    <ul class="docs-month-filter-list">
      <li v-for="row in filteredRows" :key="row.id" class="docs-month-filter-row">
        <span>{{ row.id }}</span>
        <span>{{ row.label }}</span>
        <span>{{ row.total }}</span>
      </li>
    </ul>
  </div>

  <h4 class="docs-month-heading">Single month</h4>
  <J3MonthPicker v-model="singleMonth" mode="single" label="Statement month" />

  <h4 class="docs-month-heading">Month span without quick picks</h4>
  <J3MonthPicker
    v-model="spanMonths"
    mode="span"
    label="Quarter span"
    :presets="false"
  />
</template>

<style scoped>
.docs-month-filter {
  display: grid;
  gap: var(--v5-size-space-8);
  min-width: 0;
  max-width: 420px;
}

.docs-month-filter-list {
  display: grid;
  gap: var(--v5-size-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.docs-month-filter-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--v5-size-space-8);
  padding: var(--v5-size-space-6) var(--v5-size-space-8);
  border: var(--v5-size-hair) solid var(--color-v5-line);
  color: var(--color-v5-text);
  font-variant-numeric: tabular-nums;
}

.docs-month-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
