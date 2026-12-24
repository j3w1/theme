<script setup lang="ts">
import { J3Progress, J3RouteProgress } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Determinate (68%)</small>
      <div class="docs-state-render">
        <J3Progress label="Publishing" :value="68" data-j3-component="J3Progress" data-j3-state="determinate" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Indeterminate (30% slide)</small>
      <div class="docs-state-render">
        <J3Progress label="Publishing" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>RouteProgress (2 px)</small>
      <div class="docs-state-render">
        <J3RouteProgress inline label="Publishing" :progress="68" />
      </div>
    </div>
  </StateGrid>
</template>
