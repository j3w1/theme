<script setup lang="ts">
import { J3SkipLink, J3Text } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>At rest</small>
      <div class="docs-state-render docs-state-render--hug">
        <!-- v1.38 keeps the room of the hidden link. -->
        <div class="rest-room">
          <J3SkipLink href="#states" label="Skip to results" data-j3-component="J3SkipLink" data-j3-state="rest" />
        </div>
        <J3Text kind="small" text="Tab to reveal the link." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focused (first Tab)</small>
      <div class="docs-state-render docs-state-render--hug docs-state-render--focus">
        <J3SkipLink href="#states" label="Skip to results" />
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>

<style scoped>
.rest-room {
  min-height: 24px;
}
</style>
