<script setup lang="ts">
import { J3MilestoneTrack, type J3MilestoneTrackItem } from "@j3w1/ui";

const stops: J3MilestoneTrackItem[] = [
  { label: "Factory · Shenzhen", planned: "Apr 04", actual: "Apr 04", state: "ok" },
  { label: "Port · Yantian", planned: "Apr 07", actual: "Apr 08", delay: 1, state: "warning" },
  { label: "Vessel · MSC Alma", planned: "Apr 09", actual: "Apr 10", delay: 1, state: "warning" },
  { label: "Port · Callao", planned: "Apr 28", eta: "Apr 30", delay: 2, state: "warning" },
  { label: "Warehouse · Lima", planned: "May 02", eta: "May 04", delay: 2, state: "idle" },
];
</script>

<template>
  <J3MilestoneTrack label="Container route" :items="stops" />
</template>
