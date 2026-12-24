<script setup lang="ts">
import { J3DescriptionList } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default (selectable="all" on hashes)</small>
      <div class="docs-state-render">
        <J3DescriptionList :items="{ Commit: 'cd721daf', Status: '✓ verified' }" selectable="all" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading skeleton</small>
      <div class="docs-state-render">
        <J3DescriptionList loading />
      </div>
    </div>
  </StateGrid>
</template>
