<script setup lang="ts">
import { ref } from "vue";
import { J3FxConverter } from "@j3w1/ui";

const amount = ref(10000);
const from = ref("USD");
const to = ref("CNY");
</script>

<template>
  <J3FxConverter
    v-model:amount="amount"
    v-model:from="from"
    v-model:to="to"
    :fee-pct="0.25"
    as-of="14:02"
    source="Desk quote"
    :age-minutes="3"
  />
</template>
