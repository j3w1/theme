<script setup lang="ts">
import { J3PageActions } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Read only</small>
      <div class="docs-state-render">
        <J3PageActions text="# Welcome" data-j3-component="J3PageActions" data-j3-state="read-only" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Markdown open</small>
      <div class="docs-state-render">
        <J3PageActions text="# Welcome" markdown />
      </div>
    </div>
  </StateGrid>
</template>
