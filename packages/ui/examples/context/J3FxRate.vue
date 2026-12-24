<script setup lang="ts">
import { ref } from "vue";
import { J3Button, J3Cluster, J3FxRate, J3Grid, J3Stack } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { freshRate, staleRate } from "../parts/finance-samples";

const rate = ref(freshRate.rate);
const change = ref(freshRate.changePct);

function tick(direction: 1 | -1) {
  rate.value = Number((rate.value + direction * 0.0018).toFixed(4));
  change.value = Number((change.value + direction * 0.05).toFixed(2));
}
</script>

<template>
  <ExampleGroup caption="Live ticks (600 ms flash) &amp; stale quote (&gt; 15 min)">
    <J3Stack :gap="10">
      <J3Cluster>
        <J3Button variant="secondary" @click="tick(1)">Tick up</J3Button>
        <J3Button variant="secondary" @click="tick(-1)">Tick down</J3Button>
      </J3Cluster>
      <J3Grid :min="240" :gap="12">
        <J3FxRate
          v-bind="freshRate"
          :rate="rate"
          :bid="Number((rate - 0.0012).toFixed(4))"
          :ask="Number((rate + 0.0012).toFixed(4))"
          :change-pct="change"
        />
        <J3FxRate v-bind="staleRate" />
      </J3Grid>
    </J3Stack>
  </ExampleGroup>
</template>
