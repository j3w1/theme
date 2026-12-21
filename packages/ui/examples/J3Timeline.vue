<script setup lang="ts">
import { J3Timeline, type J3TimelineItem } from "@j3w1/ui";

const releaseSteps: J3TimelineItem[] = [
  { id: "tokens", label: "Tokens generated", state: "ok", stateLabel: "done", meta: "j3w1 · Mon 11:10" },
  { id: "review", label: "Components in review", state: "info", stateLabel: "in review", meta: "Ana · Tue 14:20" },
  { id: "release", label: "Release 5.0.0", state: "idle", stateLabel: "open", meta: "Scheduled · Fri 16:00" },
];
</script>

<template>
  <J3Timeline progress :items="releaseSteps" current="review" />
</template>
