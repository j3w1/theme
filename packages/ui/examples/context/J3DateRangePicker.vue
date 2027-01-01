<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, J3DateRangePicker, type J3DateRangeValue } from "@j3w1/ui";

const limited = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-14" });
const custom = ref<J3DateRangeValue>({ start: "", end: "" });
const viaDatePicker = ref<J3DateRangeValue>({ start: "2026-12-28", end: "2027-01-03" });
</script>

<template>
  <J3DateRangePicker
    v-model="limited"
    label="Sprint window"
    min="2026-12-01"
    max="2026-12-31"
    :max-span="14"
  />
  <h4 class="docs-date-range-heading">Without quick picks</h4>
  <J3DateRangePicker
    v-model="custom"
    label="Custom window"
    :presets="false"
    start-placeholder="From"
    end-placeholder="Through"
  />
  <h4 class="docs-date-range-heading">Via J3DatePicker range</h4>
  <J3DatePicker v-model="viaDatePicker" range label="Year-end window" />
</template>

<style scoped>
.docs-date-range-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
