<script setup lang="ts">
import { J3Chip } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Chip label="Forms" :pressed="false" data-j3-component="J3Chip" data-j3-state="default-rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Selected</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Chip label="Forms" pressed />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
        <J3Chip label="Forms" :pressed="false" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Chip label="Archived" :pressed="false" disabled />
      </div>
    </div>
  </StateGrid>
</template>
