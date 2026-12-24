<script setup lang="ts">
import { ref } from "vue";
import { J3Splitter } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const rest = ref(45);
const active = ref(45);
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Rest handle (6 px)</small>
      <div class="docs-state-render">
        <J3Splitter v-model="rest" data-j3-component="J3Splitter" data-j3-state="rest">
          <template #first>Files</template>
          <template #second>Details</template>
        </J3Splitter>
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Focused / active</small>
      <div class="docs-state-render docs-state-render--focus">
        <J3Splitter v-model="active">
          <template #first>Files</template>
          <template #second>Details</template>
        </J3Splitter>
      </div>
    </div>
  </StateGrid>
</template>
