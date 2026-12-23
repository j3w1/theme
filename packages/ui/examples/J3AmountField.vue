<script setup lang="ts">
import { ref } from "vue";
import { J3AmountField } from "@j3w1/ui";

const amount = ref(12500);
const currency = ref("USD");
</script>

<template>
  <J3AmountField
    v-model="amount"
    v-model:currency="currency"
    label="Transfer amount"
    :max="50000"
    :quick-amounts="[2500, 10000, 25000]"
    hint="Same-day settlement cut-off is 16:00."
  />
</template>
