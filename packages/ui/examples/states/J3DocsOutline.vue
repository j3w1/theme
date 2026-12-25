<script setup lang="ts">
import { J3DocsOutline } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";

const sections = [
  { id: "usage", text: "Usage" },
  { id: "examples", text: "Examples" },
  { id: "api", text: "API" },
];
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Active section</small>
      <div class="docs-state-render">
        <J3DocsOutline class="outline" :items="sections" active="api" data-j3-component="J3DocsOutline" data-j3-state="active-section" />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.outline {
  max-width: 220px;
  height: 152px;
}
</style>
