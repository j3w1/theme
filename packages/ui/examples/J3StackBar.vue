<script setup lang="ts">
import { J3StackBar, type J3StackBarItem } from "@j3w1/ui";

const capacity: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];
</script>

<template>
  <J3StackBar label="Disk allocation" :items="capacity" :max="100" style="max-width: 480px" />
</template>
