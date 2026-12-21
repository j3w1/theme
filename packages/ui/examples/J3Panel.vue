<script setup lang="ts">
import { J3Button, J3Panel } from "@j3w1/ui";
</script>

<template>
  <J3Panel title="Packing list" description="12 cartons" :height="120" scroll-key="packing-list">
    <template #actions><J3Button>Refresh</J3Button></template>
    <p v-for="n in 12" :key="n">Carton {{ n }} packed and labelled.</p>
    <template #footer><J3Button>Review</J3Button></template>
  </J3Panel>
</template>
