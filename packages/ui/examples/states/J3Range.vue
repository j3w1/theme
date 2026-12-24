<script setup lang="ts">
import { ref } from "vue";
import { J3Range } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const rest = ref(40);
const focused = ref(40);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3Range v-model="rest" label="Preview volume" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focus</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3Range v-model="focused" label="Preview volume" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3Range label="Preview volume" :model-value="40" disabled />
      </div>
    </div>
  </StateGrid>
</template>
