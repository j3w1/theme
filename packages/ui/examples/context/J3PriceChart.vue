<script setup lang="ts">
import { ref } from "vue";
import { J3PriceChart, type J3ChoiceValue } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { dailyCandles, priceSeries } from "../parts/finance-samples";

const range = ref<J3ChoiceValue>("1M");
</script>

<template>
  <J3PriceChart title="USD / CNY · daily candles" mode="candlestick" :points="dailyCandles" as-of="14:02" />
  <ExampleGroup caption="Hover or drag across the curve · green above baseline, red below">
    <J3PriceChart v-model:range="range" title="Treasury net value" currency="USD" :points="priceSeries" :baseline="119000" as-of="14:02" source="Desk mark" />
  </ExampleGroup>
</template>
