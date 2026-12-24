<script setup lang="ts">
import { ref } from "vue";
import { J3TimeRange } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const month = ref<string | number>("1M");
const custom = ref<string | number>("Custom");
</script>

<template>
  <StateGrid subtle single>
    <div class="docs-state-unit">
      <small>Selected · 1M</small>
      <div class="docs-state-render">
        <J3TimeRange v-model="month" data-j3-component="J3TimeRange" data-j3-state="default" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Custom selected</small>
      <div class="docs-state-render">
        <J3TimeRange v-model="custom" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3TimeRange model-value="1M" disabled />
      </div>
    </div>
  </StateGrid>
</template>
