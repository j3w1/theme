<script setup lang="ts">
/* A sample that shows a state the reader cannot leave, such as J3SettingsPanel's unsaved changes: the component gets the
   j3-specimen key, so it does not guard the page. Unlike Stage.vue it adds no box and the sample keeps its input.
   J3Dialog, J3CommandPalette, J3Popover, J3Menu and the pickers read the same key and draw open or inline in here. */
import { provide } from "vue";

provide("j3-specimen", true);
</script>

<template>
  <slot />
</template>
