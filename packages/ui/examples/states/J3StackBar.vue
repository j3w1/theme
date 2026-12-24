<script setup lang="ts">
import { J3StackBar, type J3StackBarItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const capacity: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Populated</small>
      <div class="docs-state-render">
        <J3StackBar label="Capacity" :items="capacity" data-j3-component="J3StackBar" data-j3-state="populated" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3StackBar label="Capacity" :items="[]" />
      </div>
    </div>
  </StateGrid>
</template>
