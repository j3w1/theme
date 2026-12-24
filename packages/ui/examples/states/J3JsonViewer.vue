<script setup lang="ts">
import { J3JsonViewer } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Expanded branch</small>
      <div class="docs-state-render">
        <J3JsonViewer :value="{ file: 'draft', count: 2 }" data-j3-component="J3JsonViewer" data-j3-state="expanded-branch" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Collapsed object</small>
      <div class="docs-state-render">
        <J3JsonViewer :value="{ config: { count: 2 } }" />
      </div>
    </div>
  </StateGrid>
</template>
