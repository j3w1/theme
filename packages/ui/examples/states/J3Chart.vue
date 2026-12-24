<script setup lang="ts">
import { J3Chart, type J3ChartItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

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
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Populated</small>
      <div class="docs-state-render">
        <J3Chart label="Daily orders" type="bar" :items="orders" :height="130" data-j3-component="J3Chart" data-j3-state="populated" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading (skeleton)</small>
      <div class="docs-state-render">
        <J3Chart label="Daily orders" type="bar" loading :height="130" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3Chart label="Daily orders" type="bar" :items="[]" :height="130" />
      </div>
    </div>
  </StateGrid>
</template>
