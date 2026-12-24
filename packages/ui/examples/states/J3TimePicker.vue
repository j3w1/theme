<script setup lang="ts">
import { ref } from "vue";
import { J3TimePicker } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const rest = ref("14:15");
const invalid = ref("14:15");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default (~128 px)</small>
      <div class="docs-state-render">
        <J3TimePicker v-model="rest" label="Start" use24h data-j3-component="J3TimePicker" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render">
        <J3TimePicker v-model="invalid" label="Start" use24h error="Choose a time after 09:30." />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3TimePicker label="Start" use24h model-value="14:15" disabled />
      </div>
    </div>
  </StateGrid>
</template>
