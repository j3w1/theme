<script setup lang="ts">
import { J3SkipLink } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
</script>

<template>
  <!-- The focused look, held over the empty top line of the main example's box. -->
  <Stage class="docs-skip-still docs-state-render--focus">
    <J3SkipLink href="#usage" label="Skip to content" />
  </Stage>
</template>

<style>
.docs-example:has(> .docs-skip-still) {
  position: relative;
}

/* The frame's 12 px, then the box's line and its 8 and 12 px. */
.docs-example > .docs-example-live + .docs-skip-still {
  position: absolute;
  top: 21px;
  left: 25px;
  margin: 0;
}

@media (max-width: 600px) and (not (pointer: coarse)) {
  .docs-example > .docs-example-live + .docs-skip-still {
    top: 17px;
    left: 21px;
  }
}
</style>
