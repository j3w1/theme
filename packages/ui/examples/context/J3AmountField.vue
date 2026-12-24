<script setup lang="ts">
import { ref } from "vue";
import { J3AmountField } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";

const amount = ref(12500);
const currency = ref("USD");
</script>

<template>
  <ExampleGroup caption="Live comma grouping, quick amounts &amp; paste clean-up">
    <J3AmountField
      v-model="amount"
      v-model:currency="currency"
      label="Wire amount"
      :max="50000"
      :quick-amounts="[2500, 10000, 25000]"
      hint="Try pasting $14,820.50 USD"
    />
  </ExampleGroup>
</template>
