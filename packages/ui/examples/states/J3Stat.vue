<script setup lang="ts">
import { J3Stat } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Loaded</small>
      <div class="docs-state-render">
        <J3Stat framed label="Components" :value="70" data-j3-component="J3Stat" data-j3-state="loaded" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading skeleton</small>
      <div class="docs-state-render">
        <J3Stat framed loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Stat framed error="Unavailable" />
      </div>
    </div>
  </StateGrid>
</template>
