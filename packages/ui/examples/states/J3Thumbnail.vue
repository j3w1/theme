<script setup lang="ts">
import { J3Thumbnail } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import parcel from "../assets/parcel.svg";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Thumbnail :src="parcel" alt="Package" data-j3-component="J3Thumbnail" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover (border #e53935)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover">
        <J3Thumbnail :src="parcel" alt="Package" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
        <J3Thumbnail :src="parcel" alt="Package" />
      </div>
    </div>
  </StateGrid>
</template>
