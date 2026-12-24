<script setup lang="ts">
import { ref } from "vue";
import { J3NumberField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const workers = ref(5);
const fewest = ref(0);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3NumberField v-model="workers" label="Workers" :min="0" :max="10" data-j3-component="J3NumberField" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>At min (− faded)</small>
      <div class="docs-state-render">
        <J3NumberField v-model="fewest" label="Workers" :min="0" :max="10" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3NumberField label="Workers" :min="0" :max="10" :model-value="5" disabled />
      </div>
    </div>
  </StateGrid>
</template>
