<script setup lang="ts">
import { ref } from "vue";
import { J3Chart, type J3ChartItem } from "@j3w1/ui";

// A null value is a day without a reading; series picks the bar's colour.
const shipped: J3ChartItem[] = [
  { label: "Mon", value: 14, series: 0 },
  { label: "Tue", value: 27, series: 0 },
  { label: "Wed", value: null, series: 0 },
  { label: "Thu", value: 33, series: 0 },
  { label: "Fri", value: 22, series: 0 },
  { label: "Sat", value: 36, series: 0 },
  { label: "Sun", value: 40, series: 1 },
];
const picked = ref("");
function pick(item: J3ChartItem): void {
  picked.value = item !== null && typeof item === "object" && "label" in item ? (item.label ?? "") : "";
}
</script>

<template>
  <J3Chart label="Components shipped per batch" type="bar" :items="shipped" values="all" :height="125" @select="pick" />
  <small v-if="picked" role="status">{{ picked }}</small>
</template>
