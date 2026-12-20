<script setup lang="ts">
import { ref } from "vue";
import { J3JsonViewer, type J3JsonSelectPayload } from "@j3w1/ui";

const order = {
  id: "R14",
  items: 18,
  shipment: { origin: "Yiwu", verified: true },
};
const selected = ref<J3JsonSelectPayload | null>(null);
</script>

<template>
  <J3JsonViewer
    label="order"
    :value="order"
    :expand-depth="2"
    selectable
    @select="(payload) => { selected = payload; }"
  />
</template>
