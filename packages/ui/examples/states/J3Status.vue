<script setup lang="ts">
import { J3Status } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Inline</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Status state="ok" label="passed" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Live pulse</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Status state="ok" label="streaming" live />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Boxed</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Status state="failed" label="blocked" boxed />
      </div>
    </div>
  </StateGrid>
</template>
