<script setup lang="ts">
import { J3Heatmap, type J3HeatmapItem } from "@j3w1/ui";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const activity: J3HeatmapItem[] = Array.from({ length: 168 }, (_, index) => {
  const day = index % 7;
  const hour = Math.floor(index / 7);
  const peak = day < 5 && hour >= 9 && hour <= 17 ? 12 : 3;
  const value = Math.max(0, Math.round(peak + Math.sin(index * 0.7) * 5 + (hour === 14 ? 7 : 0)));
  return { label: `${days[day]} ${String(hour).padStart(2, "0")}:00`, value };
});
</script>

<template>
  <J3Heatmap label="Deploys by hour" :items="activity" :columns="24" />
</template>
