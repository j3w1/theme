<script setup lang="ts">
import { J3Lightbox } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import Stage from "../parts/Stage.vue";
import parcel from "../assets/parcel.svg";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Fit view (100%)</small>
      <div class="docs-state-render">
        <Stage>
          <div class="picture">
            <J3Lightbox open title="Parcel preview" alt="Parcel outline" :src="parcel" :index="0" :total="3" data-j3-component="J3Lightbox" data-j3-state="fit" />
          </div>
        </Stage>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Zoomed (200%)</small>
      <div class="docs-state-render">
        <Stage>
          <div class="picture">
            <J3Lightbox open title="Parcel preview" alt="Parcel outline" :src="parcel" :index="0" :total="3" zoomed />
          </div>
        </Stage>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.picture {
  width: min(100%, 280px);
}

/* v1.38's page, not its component, caps the picture and hides the hint in these samples (built html:6008, 6012; A368). */
.picture :deep(.j3-lightbox-image) {
  max-height: 120px;
}

.picture :deep(.j3-lightbox-hint) {
  display: none;
}
</style>
