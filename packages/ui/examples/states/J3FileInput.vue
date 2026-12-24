<script setup lang="ts">
import { J3FileInput } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Idle drop card</small>
      <div class="docs-state-render">
        <J3FileInput aria-label="Attachments" accept=".png,.svg,.json" :max-bytes="10485760" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Drag-over glow</small>
      <div class="docs-state-render">
        <J3FileInput aria-label="Attachments" accept=".png,.svg,.json" :max-bytes="10485760" dragging />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3FileInput aria-label="Attachments" accept=".png,.svg,.json" :max-bytes="10485760" disabled />
      </div>
    </div>
  </StateGrid>
</template>
