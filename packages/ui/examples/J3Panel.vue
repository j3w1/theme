<script setup lang="ts">
import { J3Button, J3Panel } from "@j3w1/ui";
</script>

<template>
  <J3Panel :height="120" label="Packing list" scroll-key="packing-list">
    <template #header><h2>Packing list</h2></template>
    <p v-for="n in 12" :key="n">Carton {{ n }} packed and labelled.</p>
    <template #footer><J3Button>Review</J3Button></template>
  </J3Panel>
</template>
