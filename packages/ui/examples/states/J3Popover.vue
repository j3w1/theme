<script setup lang="ts">
import { J3Popover } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import Stage from "../parts/Stage.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Closed trigger</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Popover label="Filter">Last checked at 14:00</J3Popover>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Open trigger</small>
      <div class="docs-state-render docs-state-render--hug">
        <Stage>
          <J3Popover label="Filter" open>Last checked at 14:00</J3Popover>
        </Stage>
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
