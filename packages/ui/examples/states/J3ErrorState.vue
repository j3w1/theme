<script setup lang="ts">
import { J3ErrorState } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Block (details closed)</small>
      <div class="docs-state-render">
        <J3ErrorState title="Request failed" message="Check the connection." details="504 Gateway Timeout" retry data-j3-component="J3ErrorState" data-j3-state="block" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Inline one-line</small>
      <div class="docs-state-render">
        <J3ErrorState title="Could not load metrics" inline retry />
      </div>
    </div>
  </StateGrid>
</template>
