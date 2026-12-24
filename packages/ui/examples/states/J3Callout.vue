<script setup lang="ts">
import { J3Callout } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>Tip</small>
      <div class="docs-state-render">
        <J3Callout kind="tip" text="Pin a route." data-j3-component="J3Callout" data-j3-state="tip" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3Callout kind="error" text="Check the destination." />
      </div>
    </div>
  </StateGrid>
</template>
