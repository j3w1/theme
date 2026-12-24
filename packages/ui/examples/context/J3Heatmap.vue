<script setup lang="ts">
import { J3Heatmap, type J3HeatmapItem } from "@j3w1/ui";

const deploys: J3HeatmapItem[] = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const day = index % 2;
  const position = hour * 7 + 5 + day;
  const value = Math.round(9 * Math.max(0.08, Math.sin(((hour - 6) * Math.PI) / 15)) * (0.35 + ((position * 13) % 23) / 30));
  return { label: `${day ? "Sun" : "Sat"} ${String(hour).padStart(2, "0")}:00`, value };
});
</script>

<template>
  <J3Heatmap label="Weekend deploys" :items="deploys" :row-names="['Sat', 'Sun']" />
</template>
