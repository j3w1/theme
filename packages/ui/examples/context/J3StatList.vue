<script setup lang="ts">
import { J3StatList } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { treasuryFigures } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Key-value rows with inset hairlines between groups only">
    <J3StatList title="Treasury snapshot" :items="treasuryFigures" />
  </ExampleGroup>
</template>
