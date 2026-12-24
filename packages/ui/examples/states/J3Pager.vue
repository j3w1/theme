<script setup lang="ts">
import { J3Pager } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle>
    <div class="docs-state-unit">
      <small>First page</small>
      <div class="docs-state-render">
        <J3Pager :next="{ label: 'Reference', id: 'main' }" data-j3-component="J3Pager" data-j3-state="first-page" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Last page</small>
      <div class="docs-state-render">
        <J3Pager :previous="{ label: 'Getting started', id: 'main' }" />
      </div>
    </div>
  </StateGrid>
</template>
