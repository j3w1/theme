<script setup lang="ts">
import { J3Grid, J3Stat } from "@j3w1/ui";
</script>

<template>
  <J3Grid :min="160" :gap="12">
    <J3Stat framed label="Render p95" value="14.2 ms" detail="▼ 12% vs last week" />
    <J3Stat framed label="Available cash" :value="84240.5" currency="USD" money-kind="balance" detail="+2.4% today" />
    <J3Stat framed label="Feed status" error="Unavailable" />
  </J3Grid>
</template>
