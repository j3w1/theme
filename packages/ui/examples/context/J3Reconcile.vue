<script setup lang="ts">
import { J3Reconcile, J3Stack } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { reconcileSamples } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="All four reconciliation states (glyph + colour, never colour alone)">
    <J3Stack :gap="10">
      <J3Reconcile v-for="sample in reconcileSamples" :key="sample.state" v-bind="sample" />
    </J3Stack>
  </ExampleGroup>
</template>
