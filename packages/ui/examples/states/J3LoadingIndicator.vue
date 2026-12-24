<script setup lang="ts">
import { J3LoadingIndicator } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>12 px inline</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3LoadingIndicator label="Syncing" size="sm" data-j3-component="J3LoadingIndicator" data-j3-state="inline-12" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>16 px default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3LoadingIndicator label="Syncing" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>24 px block</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3LoadingIndicator label="Syncing" size="lg" />
      </div>
    </div>
  </StateGrid>
</template>
