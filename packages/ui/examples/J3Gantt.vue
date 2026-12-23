<script setup lang="ts">
import { J3Gantt, type J3GanttItem } from "@j3w1/ui";

const tasks: J3GanttItem[] = [
  { label: "Purchase order", start: 0, end: 4, progress: 1, range: "Apr 1–4" },
  { label: "Production", start: 3, end: 14, progress: 0.85, range: "Apr 4–14" },
  { label: "QC inspection", start: 13, end: 16, progress: 0.4, range: "Apr 14–16" },
  { label: "Ocean freight", start: 16, end: 27, progress: 0, range: "Apr 17–27" },
  { label: "Customs + port", start: 26, end: 30, progress: 0, range: "Apr 27–30" },
];
</script>

<template>
  <J3Gantt label="April schedule" :items="tasks" :today="13" :max="30" />
</template>
