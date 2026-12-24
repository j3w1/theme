<script setup lang="ts">
import { J3TextField } from "@j3w1/ui";
import HeldNote from "../parts/HeldNote.vue";
import StateGrid from "../parts/StateGrid.vue";
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3TextField label="Repository" model-value="theme" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Hover (border only)</small>
      <div class="docs-state-render docs-state-render--hover">
        <J3TextField label="Repository" model-value="theme" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3TextField label="Repository" model-value="theme" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Read-only</small>
      <div class="docs-state-render">
        <J3TextField label="Repository" model-value="theme" readonly />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render">
        <J3TextField label="Repository" model-value="theme" error="Lowercase letters only." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy (inline ring)</small>
      <div class="docs-state-render">
        <J3TextField label="Repository" model-value="theme" loading />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3TextField label="Repository" model-value="theme" disabled />
      </div>
    </div>
  </StateGrid>
  <HeldNote />
</template>
