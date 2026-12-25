<script setup lang="ts">
import { J3ApiTable } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>One event</small>
      <div class="docs-state-render">
        <J3ApiTable name="Export" :rows="[['@refresh', 'event', 'Request the latest estimate.']]" data-j3-component="J3ApiTable" data-j3-state="one-event" />
      </div>
    </div>
  </StateGrid>
</template>
