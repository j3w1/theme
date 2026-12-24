<script setup lang="ts">
import { ref } from "vue";
import { J3PriceChart, type J3ChoiceValue, type J3PriceChartPoint } from "@j3w1/ui";

/* The gallery page shows J3TimeRange as its own sample below, so the chart hides its period options. */
const range = ref<J3ChoiceValue>("1M");
const points: readonly J3PriceChartPoint[] = [
  { label: "Nov 15", value: 118200 },
  { label: "Nov 19", value: 119450 },
  { label: "Nov 23", value: 117100 },
  { label: "Nov 27", value: 116400 },
  { label: "Dec 01", value: 118900 },
  { label: "Dec 04", value: 121300 },
  { label: "Dec 07", value: 120600 },
  { label: "Dec 10", value: 123100 },
  { label: "Dec 12", value: 124250 },
  { label: "Dec 14", value: 126480 },
];
</script>

<template>
  <J3PriceChart
    v-model:range="range"
    title="Treasury net value"
    currency="USD"
    :points="points"
    :ranges="[]"
    as-of="14:02"
    source="Desk mark"
  />
</template>
