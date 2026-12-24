<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Checkbox } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const focused = ref(true);
const accepted = ref(false);
// The box pulses as its error appears, so a new key plays the submit pulse again.
const pulse = ref(0);
</script>

<template>
  <h3 class="docs-states-heading">States (disabled 38% &amp; invalid with submit halo pulse)</h3>
  <StateGrid>
    <div class="docs-state-unit">
      <div class="docs-state-render docs-state-render--focus">
        <J3Checkbox v-model="focused" label="Focus around row" />
      </div>
    </div>
    <div class="docs-state-unit">
      <div class="docs-state-render">
        <J3Checkbox label="Disabled off (38%)" :model-value="false" disabled />
      </div>
    </div>
    <div class="docs-state-unit">
      <div class="docs-state-render">
        <J3Checkbox label="Disabled on (38%)" :model-value="true" disabled />
      </div>
    </div>
    <div class="docs-state-unit">
      <div class="docs-state-render">
        <J3Checkbox :key="pulse" v-model="accepted" label="Accept release checklist" error="Confirm the checklist before publishing." />
      </div>
    </div>
    <div class="docs-state-unit docs-state-action">
      <small>Submit pulse</small>
      <div class="docs-state-render">
        <J3Button @click="pulse += 1">Test submit pulse (300 ms)</J3Button>
      </div>
    </div>
  </StateGrid>
</template>

<style scoped>
.docs-states-heading {
  margin: 0 0 calc(-1 * var(--v5-size-space-4));
}

.docs-state-action {
  align-self: end;
}
</style>
