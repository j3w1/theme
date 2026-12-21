<script setup lang="ts">
import { J3Gauge, J3Stack } from "@j3w1/ui";
</script>

<template>
  <J3Stack>
    <J3Gauge
      label="Weekly compute quota"
      caption="Resets Thu 04:00"
      :value="73"
      :max="100"
      :marker="71"
      marker-label="Now · day 5 of 7"
      pace-warning="At this pace it runs out Wed 22:00"
    />
    <J3Gauge label="Export cap" caption="Limit reached" :value="100" :max="100" :marker="85" />
  </J3Stack>
</template>
