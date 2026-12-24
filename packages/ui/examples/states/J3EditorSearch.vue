<script setup lang="ts">
import { J3EditorSearch } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Matches found</small>
      <div class="docs-state-render">
        <J3EditorSearch model-value="radius" :count="12" :index="2" :modes="['Aa']" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Zero matches</small>
      <div class="docs-state-render">
        <J3EditorSearch model-value="nothing" :count="0" :index="2" :modes="[]" />
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
/* v1.38's States draw the search field 72 px wide (html:2136), so that the bar fits its half of the page. */
.docs-state-render :deep(.j3-editor-search-field .j3-text-field-input) {
  flex-basis: 56px;
  width: 56px;
}
</style>
