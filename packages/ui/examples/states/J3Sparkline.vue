<script setup lang="ts">
import { J3Cluster, J3Sparkline } from "@j3w1/ui";
</script>

<template>
  <J3Cluster>
    <J3Sparkline label="Orders" type="bar" :items="[4, 8, 6, 10, 13, 5, 7, 12, 8, 13, 9, 13, 14, 15]" data-j3-component="J3Sparkline" data-j3-state="bar" />
    <J3Sparkline label="Latency" :items="[7, 11, 10, 6, 9, 8, 10, 9, 8, 9, 7, 3, 6, 9]" />
  </J3Cluster>
</template>
