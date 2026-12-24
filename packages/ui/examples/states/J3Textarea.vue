<script setup lang="ts">
import { J3Textarea } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3Textarea aria-label="Notes" model-value="Plain notes." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3Textarea aria-label="Notes" model-value="Focused notes." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Read-only</small>
      <div class="docs-state-render">
        <J3Textarea aria-label="Notes" model-value="Immutable log." readonly />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render">
        <J3Textarea aria-label="Notes" model-value="" error="Summary required." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Textarea aria-label="Notes" model-value="Locked text." disabled />
      </div>
    </div>
  </StateGrid>
</template>
