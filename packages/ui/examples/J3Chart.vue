<script setup lang="ts">
import { J3Chart, J3Stack, type J3ChartItem } from "@j3w1/ui";

const orders: J3ChartItem[] = [
  { label: "Mon", value: 14 },
  { label: "Tue", value: 27 },
  { label: "Wed", value: null },
  { label: "Thu", value: 33 },
  { label: "Fri", value: 22 },
  { label: "Sat", value: 36 },
  { label: "Sun", value: 40, series: 1 },
];
</script>

<template>
  <J3Stack>
    <J3Chart label="Daily orders" type="bar" :items="orders" :height="130" />
    <J3Chart label="Weekly trend" type="line" :items="[8, 13, 12, 24, 15, 17, 22]" axis />
  </J3Stack>
</template>
