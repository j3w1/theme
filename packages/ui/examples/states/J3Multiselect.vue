<script setup lang="ts">
import { ref } from "vue";
import { J3Multiselect } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const options = ["Red", "Rose", "Mint"];
const none = ref<string[]>([]);
const some = ref(["Red", "Rose"]);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Empty</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Multiselect v-model="none" label="Colours" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Selected</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Multiselect v-model="some" label="Colours" :options="options" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Multiselect label="Colours" :options="options" :model-value="['Red', 'Rose']" disabled />
      </div>
    </div>
  </StateGrid>
</template>
