<script setup lang="ts">
/* v1.38's Stage: shows an open dialog, drawer, command palette, menu or picker in place, as a picture that takes no
   input. J3Dialog, J3CommandPalette and J3Popover read the j3-specimen key and draw inline. Add docs-stage--panel to
   show a menu's or picker's panel without its button, as v1.38 does (A357). */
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

.docs-stage--panel .j3-popover--inline > .j3-popover-trigger {
  display: none;
}

.docs-stage--panel .j3-popover--inline > .j3-popover-panel {
  margin-top: 0;
}
</style>
