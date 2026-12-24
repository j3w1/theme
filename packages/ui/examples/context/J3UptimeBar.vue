<script setup lang="ts">
import { J3UptimeBar, type J3UptimeBarItem } from "@j3w1/ui";

const checks: J3UptimeBarItem[] = Array.from({ length: 12 }, (_, index) => ({
  label: `Check ${index + 25}`,
  state: index === 1 ? "degraded" : "up",
  value: 65 + (((index + 24) * 43) % 38),
}));
</script>

<template>
  <J3UptimeBar label="Last 12 checks" :items="checks" />
</template>
