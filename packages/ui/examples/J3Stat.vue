<script setup lang="ts">
import { J3Grid, J3Sparkline, J3Stat } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="150">
    <J3Stat framed label="Render p95" value="14.2 ms" detail="▼ 12% vs last week">
      <J3Sparkline label="Render p95 trend" :items="[9, 12, 10, 13, 11.5, 13.6, 14.2]" />
    </J3Stat>
    <J3Stat framed label="Bundle gzip" value="41.2 KB" detail="68% of 60 KB budget" />
  </J3Grid>
</template>
