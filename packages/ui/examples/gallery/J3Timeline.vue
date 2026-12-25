<script setup lang="ts">
import { J3Stack, J3Timeline, type J3TimelineItem } from "@j3w1/ui";

const releaseSteps: J3TimelineItem[] = [
  { id: "tokens", label: "Tokens generated", meta: "j3w1 · Mon 11:10", state: "ok", stateLabel: "done" },
  { id: "review", label: "Components in review", meta: "Ana · Tue 14:20", state: "review", stateLabel: "in review" },
  { id: "release", label: "Release 5.0.0", meta: "Scheduled · Fri 16:00", state: "queued", stateLabel: "open" },
];
// Start and end are local hours, so each entry draws its bar on the day lane.
const workday: J3TimelineItem[] = [
  { id: "draft", time: "08:30", label: "Draft", start: 8.5, end: 10 },
  { id: "review", time: "10:00", label: "Review", start: 10, end: 13 },
  { id: "send", time: "14:30", label: "Dispatch", start: 14.5, end: 16 },
];
</script>

<template>
  <J3Stack>
    <J3Timeline progress :items="releaseSteps" current="review" />
    <J3Timeline day :items="workday" current="review" />
  </J3Stack>
</template>
