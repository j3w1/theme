<script setup lang="ts">
import { J3Disclosure } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Closed</small>
      <div class="docs-state-render">
        <J3Disclosure label="Details" data-j3-component="J3Disclosure" data-j3-state="closed">No unresolved changes.</J3Disclosure>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Open</small>
      <div class="docs-state-render">
        <J3Disclosure label="Details" open>No unresolved changes.</J3Disclosure>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Disclosure label="Details" disabled>No unresolved changes.</J3Disclosure>
      </div>
    </div>
  </StateGrid>
</template>
