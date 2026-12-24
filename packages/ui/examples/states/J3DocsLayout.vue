<script setup lang="ts">
import { J3Prose } from "@j3w1/ui";
import { J3DocsLayout } from "@j3w1/ui/docs";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Reading area</small>
      <div class="docs-state-render">
        <J3DocsLayout wide data-j3-component="J3DocsLayout" data-j3-state="reading-area">
          <J3Prose as="p">Follow a container from pickup to delivery.</J3Prose>
        </J3DocsLayout>
      </div>
    </div>
  </StateGrid>
</template>
