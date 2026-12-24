<script setup lang="ts">
import { J3EmptyState } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Standard (28 / 16 px)</small>
      <div class="docs-state-render">
        <J3EmptyState title="No documents" message="Add a document to get started." data-j3-component="J3EmptyState" data-j3-state="standard" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Compact inline</small>
      <div class="docs-state-render">
        <J3EmptyState title="No documents" inline />
      </div>
    </div>
  </StateGrid>
</template>
