<script setup lang="ts">
import { J3Gantt, type J3GanttItem } from "@j3w1/ui";

const tasks: J3GanttItem[] = [
  { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
  { label: "Inspection", start: 7, end: 11, range: "Apr 8–11", progress: 1 },
  { label: "Load container", start: 10, end: 15, range: "Apr 11–15", progress: 0.6 },
  { label: "Port transfer", start: 15, end: 20, range: "Apr 16–20", progress: 0 },
  { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
];
</script>

<template>
  <J3Gantt label="April schedule" :items="tasks" :today="13" :max="30" />
</template>
