<script setup lang="ts">
import { ref } from "vue";
import { J3Skeleton, J3Stack, J3StackBar, J3Switch, type J3StackBarItem } from "@j3w1/ui";

const capacity: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];
const loaded = ref(false);
</script>

<template>
  <J3Stack :gap="12">
    <J3StackBar label="Empty (zero total)" :items="[]" />
    <J3Stack>
      <span>Loading</span>
      <J3Skeleton :lines="1" />
    </J3Stack>
    <J3Switch v-model="loaded" label="Show loaded allocation" />
    <J3StackBar v-if="loaded" label="Allocation" :items="capacity" />
  </J3Stack>
</template>
