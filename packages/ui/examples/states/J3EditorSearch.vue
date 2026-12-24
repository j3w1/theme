<script setup lang="ts">
import { J3EditorSearch } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid :min="310">
    <div class="docs-state-unit">
      <small>Matches found</small>
      <div class="docs-state-render">
        <J3EditorSearch model-value="radius" :count="12" :index="2" :modes="['Aa']" data-j3-component="J3EditorSearch" data-j3-state="matches" />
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
