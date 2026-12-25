<script setup lang="ts">
import { J3DocsSearch } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>No entries</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3DocsSearch :items="[]" title="Search a new workspace" data-j3-component="J3DocsSearch" data-j3-state="no-entries" />
      </div>
    </div>
  </StateGrid>
</template>
