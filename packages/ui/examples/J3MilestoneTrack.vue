<script setup lang="ts">
import { J3MilestoneTrack, type J3MilestoneTrackItem } from "@j3w1/ui";

const stops: J3MilestoneTrackItem[] = [
  { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
  { label: "Port arrival", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
  { label: "Vessel departure", planned: "Apr 7", actual: "Apr 7", state: "ok" },
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];
</script>

<template>
  <J3MilestoneTrack label="Container route" :items="stops" />
</template>
