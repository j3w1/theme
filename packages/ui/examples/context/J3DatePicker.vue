<script setup lang="ts">
import { ref } from "vue";
import { J3DatePicker, type J3DateRangePreset, type J3DateRangeValue } from "@j3w1/ui";

const any = ref("");
const shipBy = ref("");
const release = ref("2026-12-10");
const at = ref("08:30");
const windowRange = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-14" });
const limitedRange = ref<J3DateRangeValue>({ start: "2026-12-10", end: "2026-12-12" });
const formRange = ref<J3DateRangeValue>({ start: "2026-12-01", end: "2026-12-07" });

const rangePresets: readonly J3DateRangePreset[] = [
  { label: "Today", value: (todayIso) => ({ start: todayIso, end: todayIso }) },
  { label: "Dec 10–14", value: { start: "2026-12-10", end: "2026-12-14" } },
];
</script>

<template>
  <J3DatePicker v-model="any" label="All dates" />
  <h4 class="docs-date-heading">With limits and time</h4>
  <J3DatePicker v-model="release" v-model:time="at" label="Release window" min="2026-12-01" max="2026-12-31" />
  <h4 class="docs-date-heading">Explicit placeholder</h4>
  <J3DatePicker v-model="shipBy" label="Ship by" placeholder="Pick a ship date" />
  <h4 class="docs-date-heading">Range of dates</h4>
  <J3DatePicker v-model="windowRange" range label="Release span" />
  <h4 class="docs-date-heading">Range with limits, disabled dates, max span and presets</h4>
  <J3DatePicker
    v-model="limitedRange"
    range
    label="Sprint window"
    min="2026-12-01"
    max="2026-12-31"
    :disabled-dates="['2026-12-15']"
    :max-span="7"
    :presets="rangePresets"
  />
  <h4 class="docs-date-heading">Form submission</h4>
  <J3DatePicker v-model="formRange" range label="Billing period" start-name="billing_from" end-name="billing_to" />
</template>

<style scoped>
.docs-date-heading {
  margin: 0;
  color: var(--color-v5-heading);
}
</style>
