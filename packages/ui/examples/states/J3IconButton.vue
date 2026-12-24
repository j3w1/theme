<script setup lang="ts">
import { J3IconButton } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3IconButton label="Refresh" icon="refresh" data-j3-component="J3IconButton" data-j3-state="alone-rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover (#0d0707 lift)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--hover"><J3IconButton label="Refresh" icon="refresh" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus"><J3IconButton label="Refresh" icon="refresh" /></div>
    </div>
    <div class="docs-state-unit">
      <small>Pressed</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--pressed">
        <J3IconButton label="Pin window" icon="pin" aria-pressed="true" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy (12 px arc)</small>
      <div class="docs-state-render docs-state-render--hug"><J3IconButton label="Refresh" icon="refresh" variant="secondary" loading /></div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug"><J3IconButton label="Refresh" icon="refresh" disabled /></div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
