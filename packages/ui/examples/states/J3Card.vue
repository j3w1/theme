<script setup lang="ts">
import { J3Card } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Static (no hover)</small>
      <div class="docs-state-render">
        <J3Card title="Build">Review completed.</J3Card>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Clickable hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3Card title="Build" href="#states">Review completed.</J3Card>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Clickable focus</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3Card title="Build" href="#states">Review completed.</J3Card>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading skeleton</small>
      <div class="docs-state-render">
        <J3Card title="Build" loading />
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
