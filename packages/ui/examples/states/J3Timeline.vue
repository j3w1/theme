<script setup lang="ts">
import { J3Timeline } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Done node</small>
      <div class="docs-state-render">
        <J3Timeline progress :items="[{ id: 'Published', label: 'Published', node: 'done' }]" current="Verifying" data-j3-component="J3Timeline" data-j3-state="done" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Current node</small>
      <div class="docs-state-render">
        <J3Timeline progress :items="[{ id: 'Verifying', label: 'Verifying' }]" current="Verifying" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Pending node</small>
      <div class="docs-state-render">
        <J3Timeline progress :items="[{ id: 'Notify', label: 'Notify', node: 'pending' }]" current="Verifying" />
      </div>
    </div>
  </StateGrid>
</template>
