<script setup lang="ts">
/* The open viewer v1.38 shows as a still picture under the live example. */
import { J3Lightbox } from "@j3w1/ui";
import Stage from "../parts/Stage.vue";
import reviewPlan from "../assets/review-plan.svg";
</script>

<template>
  <Stage>
    <div class="picture">
      <J3Lightbox open title="Picture viewer" alt="Whiteboard review plan" :src="reviewPlan" :index="1" :total="3" />
    </div>
  </Stage>
</template>

<style scoped>
.picture {
  width: min(100%, 520px);
}

/* In a narrow window with a mouse v1.38 keeps 8 px around the picture; the frame's own margin is 12 px. */
@media (max-width: 600px) and (not (pointer: coarse)) {
  .picture {
    width: min(calc(100% + 8px), 520px);
    margin: 4px -4px -4px;
  }
}

.picture :deep(.j3-dialog) {
  width: 100%;
}
</style>
