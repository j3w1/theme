<script setup lang="ts">
import { J3Kbd } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Rest · black face</small>
      <div class="docs-state-render docs-state-render--hug"><J3Kbd>Ctrl</J3Kbd></div>
    </div>
    <div class="docs-state-unit">
      <small>Pressed · 1 px sink</small>
      <div class="docs-state-render docs-state-render--hug"><J3Kbd pressed>Ctrl</J3Kbd></div>
    </div>
  </StateGrid>
</template>
