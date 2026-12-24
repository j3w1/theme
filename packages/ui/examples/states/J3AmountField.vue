<script setup lang="ts">
import { ref } from "vue";
import { J3AmountField } from "@j3w1/ui";
import StateGrid from "../parts/StateGrid.vue";

const transfer = ref(12500);
const tooMuch = ref(64000);
</script>

<template>
  <StateGrid subtle :min="316">
    <div class="docs-state-unit">
      <small>Editable · quick chips</small>
      <div class="docs-state-render">
        <J3AmountField v-model="transfer" currency="USD" label="Transfer amount" :max="50000" :quick-amounts="[2500, 10000, 25000]" data-j3-component="J3AmountField" data-j3-state="editable" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Invalid</small>
      <div class="docs-state-render">
        <J3AmountField v-model="tooMuch" currency="USD" label="Transfer amount" :max="50000" />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Disabled (38%)</small>
      <div class="docs-state-render">
        <J3AmountField :model-value="5000" currency="USD" label="Transfer amount" disabled />
      </div>
    </div>
    <div class="docs-state-unit">
      <small>Loading</small>
      <div class="docs-state-render">
        <J3AmountField loading />
      </div>
    </div>
  </StateGrid>
</template>
