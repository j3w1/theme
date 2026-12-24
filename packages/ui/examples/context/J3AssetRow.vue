<script setup lang="ts">
import { J3AssetRow } from "@j3w1/ui";
import ExampleGroup from "../parts/ExampleGroup.vue";
import { assets } from "../parts/finance-samples";
</script>

<template>
  <ExampleGroup caption="Coin mark, initials fallback, sparkline &amp; right-aligned value over change">
    <div class="assets">
      <J3AssetRow v-for="asset in assets" :key="asset.code" v-bind="asset" />
    </div>
  </ExampleGroup>
</template>

<style scoped>
/* The rows drop their sparkline by the width of their container, which v1.38's page sets here (html:6841). */
.assets {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
</style>
