<script setup lang="ts">
import { J3VersionSwitch } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";

const releases = [
  { id: "current", label: "2.3 · current" },
  { id: "previous", label: "2.2 · archive" },
];
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Archive</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3VersionSwitch label="2.2" :options="releases" data-j3-component="J3VersionSwitch" data-j3-state="archive" />
      </div>
    </div>
  </StateGrid>
</template>
