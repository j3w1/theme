<script setup lang="ts">
import { J3UptimeBar, type J3UptimeBarItem } from "@j3w1/ui";

const degraded = [11, 13, 25];
const checks: J3UptimeBarItem[] = Array.from({ length: 36 }, (_, index) => ({
  label: `Check ${index + 1}`,
  state: index === 12 ? "down" : degraded.includes(index) ? "degraded" : "up",
  value: index === 12 ? 0 : 65 + ((index * 43) % 38),
}));
</script>

<template>
  <J3UptimeBar label="Dispatch API · last 36 checks" :items="checks" />
</template>
