<script setup lang="ts">
import { J3AllocationSplit } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { allocation } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Proportional bar paired with interactive tabular breakdown">
    <J3AllocationSplit title="December settlement split" currency="USD" :items="allocation" />
  </ExampleGroup>
</template>
