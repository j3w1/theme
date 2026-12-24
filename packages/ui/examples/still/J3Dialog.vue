<script setup lang="ts">
import { J3Button, J3Dialog } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <Stage class="docs-stage--above docs-dialog-still">
    <J3Dialog open title="Print labels?">
      Send 18 shipping labels to the warehouse printer.
      <template #footer>
        <J3Button>Cancel</J3Button>
        <J3Button variant="primary">Print labels</J3Button>
      </template>
    </J3Dialog>
  </Stage>
</template>

<style>
/* v1.38 stands this one in the middle, with 16 px over it and 32 px before the buttons. */
.docs-dialog-still {
  justify-items: center;
  padding: var(--v5-size-space-16) 0 var(--v5-size-space-24);
}
</style>
