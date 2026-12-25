<script setup lang="ts">
import { ref } from "vue";
import { J3DocumentGallery } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
import { documents } from "../parts/document-samples";

const selected = ref<string[]>(["doc-w12"]);
</script>

<template>
  <StateGrid subtle single style="padding: 0; border: 0">
    <div class="docs-state-unit">
      <small>Grid view · multi-select</small>
      <div class="docs-state-render">
        <J3DocumentGallery v-model:selected="selected" :items="documents" :height="300" data-j3-component="J3DocumentGallery" data-j3-state="grid-multi-select" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>List view</small>
      <div class="docs-state-render">
        <J3DocumentGallery :items="documents" view="list" :height="260" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3DocumentGallery loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Error</small>
      <div class="docs-state-render">
        <J3DocumentGallery error="Could not reach document archive." />
      </div>
    </div>
  </StateGrid>
</template>
