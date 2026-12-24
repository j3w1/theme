<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Standard (68 ch)</small>
      <div class="docs-state-render">
        <J3Prose data-j3-component="J3Prose" data-j3-state="standard">Review the latest draft before sending it to your supplier.</J3Prose>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Compact (cards)</small>
      <div class="docs-state-render">
        <J3Prose compact>Review the latest draft before sending it to your supplier.</J3Prose>
      </div>
    </div>
  </StateGrid>
</template>
