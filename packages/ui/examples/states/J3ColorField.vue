<script setup lang="ts">
import { ref } from "vue";
import { J3ColorField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const rest = ref<string | undefined>("#f73f35");
const invalid = ref<string | undefined>("#F00");
</script>

<template>
  <StateGrid>
    <div class="docs-state-unit">
      <small>Default</small>
      <div class="docs-state-render">
        <J3ColorField v-model="rest" label="Accent" data-j3-component="J3ColorField" data-j3-state="rest" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid hex</small>
      <div class="docs-state-render">
        <J3ColorField v-model="invalid" label="Accent" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3ColorField label="Accent" model-value="#f73f35" disabled />
      </div>
    </div>
  </StateGrid>
</template>
