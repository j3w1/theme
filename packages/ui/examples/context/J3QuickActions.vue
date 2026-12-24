<script setup lang="ts">
import { J3QuickActions } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { quickActions } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Three common actions">
    <J3QuickActions :items="quickActions" />
  </ExampleGroup>
</template>
