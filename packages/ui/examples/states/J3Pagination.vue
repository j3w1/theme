<script setup lang="ts">
import { J3Pagination } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>At first page (Prev 38%)</small>
      <div class="docs-state-render">
        <J3Pagination :pages="5" :model-value="1" data-j3-component="J3Pagination" data-j3-state="at-first" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>At last page (Next 38%)</small>
      <div class="docs-state-render">
        <J3Pagination :pages="5" :model-value="5" />
      </div>
    </div>
  </StateGrid>
</template>
