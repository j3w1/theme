<script setup lang="ts">
import { J3UptimeBar, type J3UptimeBarItem } from "@j3w1/ui";

const checks: J3UptimeBarItem[] = Array.from({ length: 36 }, (_, index) => ({
  label: `Check #${index + 1}`,
  state: index === 14 ? "down" : index === 15 || index === 28 ? "degraded" : "up",
  value: index === 14 ? 0 : index === 15 ? 410 : 120 + (index % 5) * 14,
}));
</script>

<template>
  <J3UptimeBar label="Dispatch API · last 36 checks" :items="checks" />
</template>
