<script setup lang="ts">
import { ref } from "vue";
import { J3Select } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const options = ["1: main", "2: editor", "3: docs"];
const rest = ref("2: editor");
const invalid = ref("2: editor");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Select v-model="rest" :aria-label="`Editor ${rest}`" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Select v-model="invalid" :aria-label="`Editor ${invalid}`" :options="options" error="Check this value." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Select aria-label="Editor 2: editor" :options="options" model-value="2: editor" disabled />
      </div>
    </div>
  </StateGrid>
</template>
