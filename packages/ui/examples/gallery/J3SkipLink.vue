<script setup lang="ts">
import { J3SkipLink, J3Text } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <!-- A picture cannot hold the keyboard focus, so StateGrid's held look shows the link as Tab reveals it. -->
  <StateGrid single style="gap: var(--v5-size-space-8); padding: 0; border: 0">
    <J3Text text="Press Tab from the previous control to reveal the skip link." />
    <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
      <J3SkipLink href="#main" label="Skip to the result" />
    </div>
  </StateGrid>
</template>
