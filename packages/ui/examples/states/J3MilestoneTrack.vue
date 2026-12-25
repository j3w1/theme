<script setup lang="ts">
import { J3MilestoneTrack } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3MilestoneTrack loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render">
        <J3MilestoneTrack :items="[]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3MilestoneTrack error="Could not load the report." />
      </div>
    </div>
  </StateGrid>
</template>
