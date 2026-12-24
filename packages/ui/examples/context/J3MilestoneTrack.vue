<script setup lang="ts">
import { J3MilestoneTrack, type J3MilestoneTrackItem } from "@j3w1/ui";

const stops: J3MilestoneTrackItem[] = [
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 1, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];
</script>

<template>
  <J3MilestoneTrack label="Remaining stops" :items="stops" />
</template>
