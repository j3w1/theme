<script setup lang="ts">
import { ref } from "vue";
import { J3Segmented, type J3ChoiceValue } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const rest = ref<J3ChoiceValue>("All");
const partly = ref<J3ChoiceValue>("All");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Segmented v-model="rest" label="View" :items="['All', 'New', 'Changed']" data-j3-component="J3Segmented" data-j3-state="default" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled option (38%)</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Segmented v-model="partly" label="View" :items="['All', 'New', { label: 'Changed', disabled: true }]" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled group</small>
      <div class="docs-state-render docs-state-render--hug">
        <J3Segmented label="View" :items="['All', 'New', 'Changed']" model-value="All" disabled />
      </div>
    </div>
  </StateGrid>
</template>
