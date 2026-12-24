<script setup lang="ts">
import { ref } from "vue";
import { J3Switch } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const enabled = ref(true);
const paused = ref(false);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>On</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Switch v-model="enabled" label="Enabled" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Off</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Switch v-model="paused" label="Paused" data-j3-component="J3Switch" data-j3-state="off" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Switch label="Locked" :model-value="true" disabled />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Busy</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Switch label="Syncing" :model-value="true" loading />
      </div>
    </div>
  </StateGrid>
</template>
