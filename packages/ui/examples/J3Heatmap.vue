<script setup lang="ts">
import { J3Heatmap, type J3HeatmapItem } from "@j3w1/ui";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// One entry per weekday and hour: work days peak in the early afternoon.
const activity: J3HeatmapItem[] = Array.from({ length: 7 * 24 }, (_, index) => {
  const day = index % 7;
  const hour = Math.floor(index / 7);
  const daylight = Math.max(0.08, Math.sin(((hour - 6) * Math.PI) / 15));
  return {
    label: `${days[day]} ${String(hour).padStart(2, "0")}:00`,
    value: Math.round((day < 5 ? 28 : 9) * daylight * (0.35 + ((index * 13) % 23) / 30)),
  };
});
</script>

<template>
  <J3Heatmap label="Deploys by hour" :items="activity" :columns="24" />
</template>
