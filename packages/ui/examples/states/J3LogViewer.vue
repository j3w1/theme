<script setup lang="ts">
import { ref } from "vue";
import { J3LogViewer, type J3LogViewerItem } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const follow = ref(true);
const batches: J3LogViewerItem[] = Array.from({ length: 18 }, (_, index) => ({ level: index % 5 ? "ok" : "warning", text: `Batch ${index + 1}` }));
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Following tail</small>
      <div class="docs-state-render">
        <J3LogViewer v-model:follow="follow" :items="batches" :height="104" data-j3-component="J3LogViewer" data-j3-state="following-tail" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Paused (scrolled up)</small>
      <div class="docs-state-render">
        <J3LogViewer :items="batches" :height="104" />
      </div>
    </div>
  </StateGrid>
</template>
