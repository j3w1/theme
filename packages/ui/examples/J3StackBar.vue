<script setup lang="ts">
import { J3Stack, J3StackBar, type J3StackBarItem } from "@j3w1/ui";

const capacity: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];
</script>

<template>
  <J3Stack>
    <J3StackBar label="Capacity" :items="capacity" :max="100" />
    <J3StackBar label="Capacity" :items="[]" empty="No allocation yet" />
  </J3Stack>
</template>
