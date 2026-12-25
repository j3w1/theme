<script setup lang="ts">
import { J3Gauge } from "@j3w1/ui";
</script>

<template>
  <J3Gauge
    label="Weekly compute quota"
    caption="Resets Thu 04:00"
    :value="73"
    :max="100"
    unit="%"
    :marker="71"
    marker-label="Now · day 5 of 7"
    pace-warning="At this pace it runs out Wed 22:00"
  />
</template>
