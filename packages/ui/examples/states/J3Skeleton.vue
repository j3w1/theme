<script setup lang="ts">
import { J3Skeleton } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Text lines</small>
      <div class="docs-state-render">
        <J3Skeleton :lines="3" data-j3-component="J3Skeleton" data-j3-state="lines" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Avatar + pill</small>
      <div class="docs-state-render">
        <J3Skeleton :lines="3" avatar />
      </div>
    </div>
  </StateGrid>
</template>
