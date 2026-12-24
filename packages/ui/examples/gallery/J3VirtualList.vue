<script setup lang="ts">
import { J3VirtualList } from "@j3w1/ui";

const events = Array.from({ length: 10000 }, (_, i) => `#${String(i + 1).padStart(5, "0")}  event.tokens.verified  ok`);
</script>

<template>
  <J3VirtualList :items="events" label="Shipment queue" :height="182" :item-height="26" :overscan="4" />
</template>
