<script setup lang="ts">
import { J3Funnel, type J3FunnelItem } from "@j3w1/ui";

const stages: J3FunnelItem[] = [
  { label: "Started", value: 82 },
  { label: "Built", value: 78 },
  { label: "Verified", value: 65 },
];
</script>

<template>
  <J3Funnel label="Release checks" :items="stages" />
</template>
