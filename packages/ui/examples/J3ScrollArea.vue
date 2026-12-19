<script setup lang="ts">
import { J3ScrollArea } from "@j3w1/ui";

const orders = Array.from({ length: 40 }, (_, i) => `Order ${1001 + i}`);
</script>

<template>
  <J3ScrollArea label="Recent orders" style="height: 240px">
    <p v-for="order in orders" :key="order">{{ order }}</p>
  </J3ScrollArea>
</template>
