<script setup lang="ts">
/* v1.38's Stage: shows an open dialog, drawer or command palette in place, as a picture that takes no input.
   J3Dialog and J3CommandPalette read the j3-specimen key and draw inline. */
import { provide } from "vue";

provide("j3-specimen", true);
</script>

<template>
  <div class="docs-stage" inert aria-hidden="true">
    <slot />
  </div>
</template>

<style>
.docs-stage {
  display: grid;
  gap: var(--v5-size-space-16);
  justify-items: start;
  justify-self: stretch;
  min-width: 0;
  max-width: 100%;
}
</style>
