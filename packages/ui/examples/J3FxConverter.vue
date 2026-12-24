<script setup lang="ts">
import { ref } from "vue";
import { J3FxConverter } from "@j3w1/ui";

const amount = ref(10000);
const from = ref("USD");
const to = ref("CNY");
// Sample rates. Your app passes its own quotes.
const rates = {
  "USD/CNY": 7.2485,
  "CNY/USD": 0.13796,
  "USD/PEN": 3.742,
  "PEN/USD": 0.26724,
  "EUR/USD": 1.0842,
  "USD/EUR": 0.9223,
  "CNY/PEN": 0.5162,
  "PEN/CNY": 1.9371,
};
</script>

<template>
  <J3FxConverter
    v-model:amount="amount"
    v-model:from="from"
    v-model:to="to"
    :rates="rates"
    :fee-pct="0.25"
    as-of="14:02"
    source="Desk quote"
    :age-minutes="3"
  />
</template>
